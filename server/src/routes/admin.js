const router = require("express").Router();
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyAdmin } = require("../lib/authMiddleware");
const { wrap, parse, id, HttpError } = require("../lib/http");
const { serializeMany, serializeOne } = require("../lib/property");
const { accruePayouts, runDuePlans } = require("../lib/engine");
const { checkYieldAlerts, checkCityAlerts } = require("../lib/alerts");
const { notify } = require("../lib/notify");

router.use(verifyAdmin);

router.get("/overview", wrap(async (req, res) => {
  const [users, properties, kyc, tickets, questions, raised, rent, deposits, recent] = await Promise.all([
    prisma.user.count(),
    prisma.property.count(),
    prisma.kycSubmission.count({ where: { status: "review" } }),
    prisma.ticket.count({ where: { status: "open" } }),
    prisma.question.count({ where: { answer: null } }),
    prisma.investment.aggregate({ _sum: { amountInvested: true } }),
    prisma.payout.aggregate({ _sum: { amount: true } }),
    prisma.transaction.aggregate({ where: { type: "deposit" }, _sum: { amount: true } }),
    prisma.investment.findMany({ orderBy: { date: "desc" }, take: 8, where: { amountInvested: { gt: 0 } }, include: { user: { select: { name: true } }, property: { select: { id: true, title: true } } } }),
  ]);
  res.json({
    users, properties, kyc, tickets, questions,
    raised: Number(raised._sum.amountInvested || 0), rent: Number(rent._sum.amount || 0), deposits: Number(deposits._sum.amount || 0),
    recent: recent.map((r) => ({ id: r.id, name: r.user.name, amount: Number(r.amountInvested), date: r.date, property: r.property })),
  });
}));

router.get("/properties", wrap(async (req, res) => {
  res.json(await serializeMany(await prisma.property.findMany({ orderBy: { id: "desc" } })));
}));

const propertyBody = z.object({
  title: z.string({ error: "Enter a title" }).trim().min(4, "Enter a title").max(120),
  city: z.string({ error: "Enter a city" }).trim().min(2, "Enter a city").max(60),
  description: z.string().trim().max(3000).default(""),
  imageUrl: z.union([z.literal(""), z.url({ protocol: /^https$/, error: "The image must be an https link" })]).default(""),
  listingType: z.enum(["Buy", "Rent"]),
  category: z.enum(["Apartment", "House", "Villa", "Commercial Plot", "Residential Plot"]),
  priceTotal: z.number({ error: "Enter the price" }).min(100, "The price must be at least $100").max(1e9),
  minInvestment: z.number({ error: "Enter the minimum" }).min(1).max(1e6),
  expectedYield: z.number({ error: "Enter the yield" }).min(0).max(50, "That yield is too high"),
  bedrooms: z.number().int().min(0).max(100),
  bathrooms: z.number().int().min(0).max(100),
  area: z.number().int().min(1).max(1e7),
  occupancy: z.number().int().min(0).max(100),
  featured: z.boolean(),
  available: z.boolean(),
  amenities: z.array(z.string().max(40)).max(20),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
});

const unique = (err) => {
  if (err.code === "P2002") throw new HttpError(400, "A property with this title already exists");
  throw err;
};

router.post("/properties", wrap(async (req, res) => {
  const data = parse(propertyBody, req.body);
  const p = await prisma.property.create({ data: { ...data, imageUrl: data.imageUrl || null } }).catch(unique);
  await checkCityAlerts(p);
  res.status(201).json(await serializeOne(p));
}));

router.put("/properties/:id", wrap(async (req, res) => {
  const propertyId = id(req.params.id);
  const data = parse(propertyBody, req.body);
  const p = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Property" WHERE id = ${propertyId} FOR UPDATE`;
    const raised = await tx.investment.aggregate({ where: { propertyId }, _sum: { amountInvested: true } });
    if (data.priceTotal < Number(raised._sum.amountInvested || 0)) throw new HttpError(400, "The price cannot be lower than the amount already raised");
    return tx.property.update({ where: { id: propertyId }, data: { ...data, imageUrl: data.imageUrl || null } });
  }).catch(unique);
  await checkYieldAlerts(p);
  res.json(await serializeOne(p));
}));

router.delete("/properties/:id", wrap(async (req, res) => {
  const propertyId = id(req.params.id);
  if (await prisma.investment.count({ where: { propertyId } })) throw new HttpError(400, "People have invested in this property. Mark it unavailable instead.");
  await prisma.property.delete({ where: { id: propertyId } });
  res.json({ success: true });
}));

router.get("/kyc", wrap(async (req, res) => {
  const list = await prisma.kycSubmission.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { id: true, name: true, email: true } } } });
  res.json(list.map(({ idHash, ...k }) => k));
}));

router.post("/kyc/:id", wrap(async (req, res) => {
  const d = parse(z.object({ status: z.enum(["verified", "rejected"]), note: z.string().trim().max(300).optional() }), req.body);
  const k = await prisma.kycSubmission.findUnique({ where: { id: id(req.params.id) } });
  if (!k) throw new HttpError(404, "Submission not found");
  if (k.status !== "review") throw new HttpError(400, "This submission was already decided");
  await prisma.$transaction([
    prisma.kycSubmission.update({ where: { id: k.id }, data: { status: d.status, note: d.note || null, decidedAt: new Date() } }),
    prisma.user.update({ where: { id: k.userId }, data: { kycStatus: d.status } }),
  ]);
  await notify(k.userId, d.status === "verified"
    ? { type: "kyc", title: "Identity verified", body: "Your investment limit has been removed.", link: "/properties" }
    : { type: "kyc", title: "Verification needs another look", body: d.note || "Please check your details and try again.", link: "/kyc" });
  res.json({ success: true });
}));

router.get("/users", wrap(async (req, res) => {
  const list = await prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
  const sums = await prisma.investment.groupBy({ by: ["userId"], _sum: { amountInvested: true } });
  const m = new Map(sums.map((s) => [s.userId, Number(s._sum.amountInvested)]));
  res.json(list.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, kycStatus: u.kycStatus, createdAt: u.createdAt, wallet: Number(u.walletBalance), invested: m.get(u.id) || 0 })));
}));

router.get("/tickets", wrap(async (req, res) => {
  res.json(await prisma.ticket.findMany({ orderBy: { updatedAt: "desc" }, take: 200, include: { messages: { orderBy: { createdAt: "asc" } }, user: { select: { name: true, email: true } } } }));
}));

router.post("/tickets/:id/reply", wrap(async (req, res) => {
  const { body } = parse(z.object({ body: z.string({ error: "Write a reply" }).trim().min(2, "Write a reply").max(2000) }), req.body);
  const t = await prisma.ticket.update({ where: { id: id(req.params.id) }, data: { status: "answered", messages: { create: { body, fromStaff: true } } } });
  await notify(t.userId, { type: "support", title: "Support replied", body: t.subject, link: "/dashboard/support" });
  res.json({ success: true });
}));

router.get("/questions", wrap(async (req, res) => {
  res.json(await prisma.question.findMany({ orderBy: [{ answeredAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }], take: 100, include: { user: { select: { name: true } }, property: { select: { id: true, title: true } } } }));
}));

router.post("/questions/:id", wrap(async (req, res) => {
  const { answer } = parse(z.object({ answer: z.string({ error: "Write an answer" }).trim().min(2, "Write an answer").max(1000) }), req.body);
  const q = await prisma.question.update({ where: { id: id(req.params.id) }, data: { answer, answeredAt: new Date() }, include: { property: { select: { id: true, title: true } } } });
  await notify(q.userId, { type: "support", title: "Your question was answered", body: q.property.title, link: `/property/${q.property.id}` });
  res.json({ success: true });
}));

// Pays any rent that is due and runs any plans that are due, right now.
router.post("/run-engine", wrap(async (req, res) => {
  const r = await accruePayouts();
  await runDuePlans();
  res.json(r);
}));

module.exports = router;
