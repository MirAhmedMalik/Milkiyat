const router = require("express").Router();
const crypto = require("crypto");
const multer = require("multer");
const FormData = require("form-data");
const fetch = require("node-fetch");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, parse, HttpError } = require("../lib/http");
const { notify } = require("../lib/notify");
const { NUTRIENT_KEY, JWT_SECRET } = require("../lib/env");

router.use(verifyAuth);

// Kept in memory and forwarded straight to Nutrient, never written to disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.mimetype);
    cb(ok ? null : new Error("Unsupported file type. Upload a JPG, PNG, WebP or PDF."), ok);
  },
});

const ID_SCHEMA = {
  type: "object",
  properties: {
    full_name: { type: "string", description: "The full legal name printed on the ID card." },
    id_number: { type: "string", description: "The national identity card number, formatted like 12345-1234567-1 for a Pakistani CNIC." },
    date_of_birth: { type: "string", description: "Date of birth printed on the card, formatted as YYYY-MM-DD." },
  },
  required: ["full_name", "id_number", "date_of_birth"],
};

const REVIEW_BELOW = 0.7;
function needsReview(c) {
  if (!c) return true;
  if (c.match === "fuzzy_match" || c.match === "not_found") return true;
  return typeof c.confidence === "number" && c.confidence < REVIEW_BELOW;
}

// What was read off each user's document, held for 30 minutes so that confirm
// can compare against it rather than trusting what the browser sends back.
const extracted = new Map();
const TTL = 30 * 60 * 1000;
setInterval(() => {
  for (const [k, v] of extracted) if (Date.now() - v.at > TTL) extracted.delete(k);
}, TTL).unref();

router.get("/status", wrap(async (req, res) => {
  const last = await prisma.kycSubmission.findFirst({ where: { userId: req.userId }, orderBy: { createdAt: "desc" } });
  const user = await prisma.user.findUnique({ where: { id: req.userId }, select: { kycStatus: true } });
  res.json({ status: user.kycStatus, note: last?.note || null, submittedAt: last?.createdAt || null, idLast4: last?.idLast4 || null, autoRead: Boolean(NUTRIENT_KEY) });
}));

router.post("/extract", upload.single("document"), wrap(async (req, res) => {
  if (!req.file) throw new HttpError(400, "No document uploaded.");
  if (!NUTRIENT_KEY) throw new HttpError(503, "Automatic reading is not set up on this server. Enter your details by hand instead.");
  try {
    const form = new FormData();
    form.append("file", req.file.buffer, { filename: req.file.originalname || "id-document", contentType: req.file.mimetype });
    form.append("instructions", JSON.stringify({
      schema: ID_SCHEMA,
      parseConfig: { mode: "understand" },
      instructions: "This is a government-issued identity card. Read the printed fields exactly as shown; do not guess missing digits.",
      options: { includeCitations: true },
    }));
    const response = await fetch("https://api.nutrient.io/extraction/extract", {
      method: "POST",
      headers: { Authorization: `Bearer ${NUTRIENT_KEY}`, ...form.getHeaders() },
      body: form,
      timeout: 60000,
    });
    if (!response.ok) throw new Error(`Nutrient responded with ${response.status}`);
    const result = await response.json();
    const data = result?.output?.data || {};
    const meta = result?.output?.metadata || {};
    const fields = { name: data.full_name || "", id_number: data.id_number || "", dob: data.date_of_birth || "" };
    const review = { name: needsReview(meta.full_name), id_number: needsReview(meta.id_number), dob: needsReview(meta.date_of_birth) };
    extracted.set(req.userId, { fields, review, at: Date.now() });
    res.json({ fields, review });
  } catch (err) {
    console.error("kyc extract:", err.message);
    throw new HttpError(502, "We could not read that document. You can enter your details by hand instead.");
  }
}));

const same = (a, b) => a.trim().toLowerCase().replace(/\s+/g, " ") === b.trim().toLowerCase().replace(/\s+/g, " ");

router.post("/confirm", wrap(async (req, res) => {
  const { fields } = parse(z.object({
    fields: z.object({
      name: z.string({ error: "Enter your full name" }).trim().min(3, "Enter your full name").max(80),
      id_number: z.string({ error: "Enter your CNIC" }).trim().regex(/^\d{5}-\d{7}-\d$/, "Enter your CNIC like 12345-1234567-1"),
      dob: z.iso.date("Enter your date of birth"),
    }),
  }), req.body);

  const dob = new Date(`${fields.dob}T00:00:00Z`);
  const adult = new Date();
  adult.setUTCFullYear(adult.getUTCFullYear() - 18);
  if (dob > adult) throw new HttpError(400, "You must be at least 18 to invest");
  if (dob.getUTCFullYear() < 1900) throw new HttpError(400, "Check your date of birth");

  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (user.kycStatus === "verified") throw new HttpError(400, "You are already verified");
  if (user.kycStatus === "review") throw new HttpError(400, "Your details are already being reviewed");

  const idHash = crypto.createHmac("sha256", JWT_SECRET).update(`cnic:${fields.id_number}`).digest("hex");
  const taken = await prisma.kycSubmission.findFirst({ where: { idHash, userId: { not: req.userId }, status: { in: ["verified", "review"] } } });
  if (taken) throw new HttpError(400, "This CNIC is already linked to another account");

  // Verified at once only when every field was read clearly from the uploaded
  // document and left unchanged. Anything else goes to an admin.
  const ex = extracted.get(req.userId);
  const matched = Boolean(ex) && Date.now() - ex.at < TTL && !Object.values(ex.review).some(Boolean)
    && same(ex.fields.name, fields.name) && same(ex.fields.id_number, fields.id_number) && same(ex.fields.dob, fields.dob);
  const status = matched ? "verified" : "review";
  await prisma.$transaction([
    prisma.kycSubmission.create({ data: { userId: req.userId, fullName: fields.name, idLast4: fields.id_number.replace(/\D/g, "").slice(-4), idHash, dob, source: ex ? "extracted" : "manual", status, decidedAt: matched ? new Date() : null } }),
    prisma.user.update({ where: { id: req.userId }, data: { kycStatus: status } }),
  ]);
  extracted.delete(req.userId);
  await notify(req.userId, matched
    ? { type: "kyc", title: "Identity verified", body: "Your investment limit has been removed.", link: "/properties" }
    : { type: "kyc", title: "Details received", body: "Our team is reviewing your identity details.", link: "/kyc" });
  res.json({ status });
}));

module.exports = router;
