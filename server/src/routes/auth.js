const router = require("express").Router();
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyAuth, signToken } = require("../lib/authMiddleware");
const { wrap, parse, HttpError } = require("../lib/http");
const { notify } = require("../lib/notify");

function serializeUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    bio: u.bio,
    role: u.role,
    kycStatus: u.kycStatus,
    walletBalance: Number(u.walletBalance),
    referralCode: u.referralCode,
    riskProfile: u.riskProfile,
    prefs: u.prefs,
    createdAt: u.createdAt,
  };
}

const email = z.email("Enter a valid email address").transform((s) => s.trim().toLowerCase());
const password = z.string({ error: "Enter a password" }).min(8, "Use at least 8 characters for your password").max(72, "That password is too long");
const newCode = () => crypto.randomBytes(4).toString("hex").toUpperCase();

router.post("/signup", wrap(async (req, res) => {
  const data = parse(z.object({
    name: z.string({ error: "Enter your name" }).trim().min(2, "Enter your full name").max(80),
    email,
    password,
    referral: z.string().trim().max(20).optional(),
  }), req.body);

  if (await prisma.user.findUnique({ where: { email: data.email } })) {
    throw new HttpError(400, "An account with this email already exists");
  }
  let referredById = null;
  if (data.referral) {
    const ref = await prisma.user.findUnique({ where: { referralCode: data.referral.toUpperCase() } });
    if (!ref) throw new HttpError(400, "That invite code was not found");
    referredById = ref.id;
  }
  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, passwordHash: await bcrypt.hash(data.password, 10), referralCode: newCode(), referredById },
  });
  await notify(user.id, { type: "welcome", title: "Welcome to Milkiyat", body: "Add demo funds to your wallet and make your first investment from $5.", link: "/dashboard/wallet" });
  if (referredById) await notify(referredById, { type: "bonus", title: "Your invite was used", body: `${data.name} joined. You both earn $5 when they first invest.`, link: "/dashboard/referrals" });
  res.status(201).json({ token: signToken(user.id), user: serializeUser(user) });
}));

router.post("/login", wrap(async (req, res) => {
  const data = parse(z.object({ email, password: z.string({ error: "Enter your password" }).min(1, "Enter your password") }), req.body);
  // Older accounts may have been saved with capital letters in the email.
  const user = await prisma.user.findFirst({ where: { email: { equals: data.email, mode: "insensitive" } } });
  if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) throw new HttpError(401, "Wrong email or password");
  res.json({ token: signToken(user.id), user: serializeUser(user) });
}));

router.get("/me", verifyAuth, wrap(async (req, res) => {
  let user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw new HttpError(401, "Account not found");
  if (!user.referralCode) user = await prisma.user.update({ where: { id: user.id }, data: { referralCode: newCode() } });
  const unread = await prisma.notification.count({ where: { userId: user.id, read: false } });
  res.json({ user: serializeUser(user), unread });
}));

router.patch("/me", verifyAuth, wrap(async (req, res) => {
  const data = parse(z.object({
    name: z.string().trim().min(2, "Enter your full name").max(80).optional(),
    phone: z.string().trim().max(20, "That phone number is too long").optional(),
    bio: z.string().trim().max(300, "Keep your bio under 300 characters").optional(),
    riskProfile: z.enum(["cautious", "balanced", "growth"]).optional(),
    prefs: z.record(z.string(), z.boolean()).optional(),
  }), req.body);
  if ("phone" in data) data.phone = data.phone || null;
  if ("bio" in data) data.bio = data.bio || null;
  const user = await prisma.user.update({ where: { id: req.userId }, data });
  res.json({ user: serializeUser(user) });
}));

router.post("/password", verifyAuth, wrap(async (req, res) => {
  const data = parse(z.object({ current: z.string({ error: "Enter your current password" }).min(1, "Enter your current password"), next: password }), req.body);
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user || !(await bcrypt.compare(data.current, user.passwordHash))) throw new HttpError(400, "Your current password is not right");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(data.next, 10) } });
  await notify(user.id, { type: "security", title: "Password changed", body: "Your password was just changed.", link: "/dashboard/settings" });
  res.json({ success: true });
}));

router.get("/referrals", verifyAuth, wrap(async (req, res) => {
  const me = await prisma.user.findUnique({
    where: { id: req.userId },
    select: { referralCode: true, referrals: { select: { name: true, createdAt: true, _count: { select: { investments: true } } }, orderBy: { createdAt: "desc" } } },
  });
  const bonus = await prisma.transaction.aggregate({ where: { userId: req.userId, type: "bonus" }, _sum: { amount: true } });
  res.json({
    code: me.referralCode,
    earned: Number(bonus._sum.amount || 0),
    friends: me.referrals.map((r) => ({ name: r.name.split(" ")[0], joined: r.createdAt, invested: r._count.investments > 0 })),
  });
}));

module.exports = router;
