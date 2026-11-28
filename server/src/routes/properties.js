const router = require("express").Router();
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, parse, id, HttpError } = require("../lib/http");
const { serializeMany, serializeOne } = require("../lib/property");
const { invest } = require("../lib/invest");

router.get("/", wrap(async (req, res) => {
  const list = await prisma.property.findMany({ orderBy: [{ featured: "desc" }, { id: "asc" }] });
  res.json(await serializeMany(list));
}));

// City and category numbers, worked out only from the live listings.
router.get("/insights", wrap(async (req, res) => {
  const list = await serializeMany(await prisma.property.findMany());
  const group = (key) => {
    const m = new Map();
    for (const p of list) {
      const g = m.get(p[key]) || { name: p[key], count: 0, yield: 0, price: 0, perSqft: 0, raised: 0, total: 0 };
      g.count += 1;
      g.yield += p.expectedYield;
      g.price += p.priceTotal;
      g.perSqft += p.area ? p.priceTotal / p.area : 0;
      g.raised += p.raised;
      g.total += p.priceTotal;
      m.set(p[key], g);
    }
    return [...m.values()]
      .map((g) => ({ name: g.name, count: g.count, avgYield: g.yield / g.count, avgPrice: g.price / g.count, avgPerSqft: g.perSqft / g.count, funded: (g.raised / g.total) * 100 }))
      .sort((a, b) => b.avgYield - a.avgYield);
  };
  const investors = await prisma.investment.findMany({ distinct: ["userId"], select: { userId: true } });
  const payouts = await prisma.payout.aggregate({ _sum: { amount: true } });
  res.json({
    cities: group("city"),
    categories: group("category"),
    totals: {
      properties: list.length,
      raised: list.reduce((s, p) => s + p.raised, 0),
      investors: investors.length,
      rentPaid: Number(payouts._sum.amount || 0),
      avgYield: list.length ? list.reduce((s, p) => s + p.expectedYield, 0) / list.length : 0,
    },
  });
}));

router.get("/:id", wrap(async (req, res) => {
  const p = await prisma.property.findUnique({ where: { id: id(req.params.id) } });
  if (!p) throw new HttpError(404, "Property not found");
  res.json(await serializeOne(p));
}));

router.post("/:id/invest", verifyAuth, wrap(async (req, res) => {
  const { amountInvested } = parse(z.object({ amountInvested: z.number({ error: "Enter a valid amount" }).positive("Enter a valid amount") }), req.body);
  const inv = await invest({ userId: req.userId, propertyId: id(req.params.id), amount: amountInvested });
  res.status(201).json({ id: inv.id, amountInvested: Number(inv.amountInvested) });
}));

router.get("/:id/questions", wrap(async (req, res) => {
  const list = await prisma.question.findMany({
    where: { propertyId: id(req.params.id) },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { user: { select: { name: true } } },
  });
  res.json(list.map((q) => ({ id: q.id, body: q.body, answer: q.answer, answeredAt: q.answeredAt, createdAt: q.createdAt, author: q.user.name.split(" ")[0] })));
}));

router.post("/:id/questions", verifyAuth, wrap(async (req, res) => {
  const { body } = parse(z.object({ body: z.string({ error: "Write your question" }).trim().min(8, "Write a slightly longer question").max(500, "Keep it under 500 characters") }), req.body);
  const q = await prisma.question.create({ data: { userId: req.userId, propertyId: id(req.params.id), body } });
  res.status(201).json({ id: q.id });
}));

// Monthly money raised for one property, for its funding chart.
router.get("/:id/history", wrap(async (req, res) => {
  const rows = await prisma.investment.findMany({ where: { propertyId: id(req.params.id) }, orderBy: { date: "asc" }, select: { amountInvested: true, date: true } });
  let total = 0;
  const byDay = new Map();
  for (const r of rows) {
    total += Number(r.amountInvested);
    byDay.set(r.date.toISOString().slice(0, 10), Math.round(total * 100) / 100);
  }
  res.json([...byDay].map(([date, raised]) => ({ date, raised })));
}));

module.exports = router;
