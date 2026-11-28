const router = require("express").Router();
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, HttpError } = require("../lib/http");
const { holdings } = require("../lib/portfolio");
const { accruePayouts } = require("../lib/engine");

router.use(verifyAuth);

const monthKey = (d) => d.toISOString().slice(0, 7);

// Month-by-month invested total and rent received, ending this month.
async function series(userId) {
  const [inv, pay] = await Promise.all([
    prisma.investment.findMany({ where: { userId }, select: { amountInvested: true, date: true } }),
    prisma.payout.findMany({ where: { userId }, select: { amount: true, period: true } }),
  ]);
  const now = new Date();
  const first = inv.reduce((m, r) => (r.date < m ? r.date : m), now);
  const months = [];
  for (let m = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1)); m <= now; m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1))) {
    months.push(monthKey(m));
  }
  let invested = 0;
  let income = 0;
  return months.map((month) => {
    invested += inv.filter((r) => monthKey(r.date) === month).reduce((s, r) => s + Number(r.amountInvested), 0);
    const rent = pay.filter((p) => p.period === month).reduce((s, p) => s + Number(p.amount), 0);
    income += rent;
    return { month, invested: Math.round(invested * 100) / 100, rent: Math.round(rent * 100) / 100, income: Math.round(income * 100) / 100 };
  });
}

const sumBy = (list, key) => {
  const m = new Map();
  for (const h of list) m.set(h[key], (m.get(h[key]) || 0) + h.units);
  return [...m].map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 })).sort((a, b) => b.value - a.value);
};

router.get("/me", wrap(async (req, res) => {
  await accruePayouts(req.userId);
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw new HttpError(404, "User not found");
  const [list, rent, history, s] = await Promise.all([
    holdings(req.userId),
    prisma.payout.aggregate({ where: { userId: req.userId }, _sum: { amount: true } }),
    prisma.investment.findMany({ where: { userId: req.userId }, orderBy: { date: "desc" }, take: 200, include: { property: { select: { id: true, title: true, city: true, imageUrl: true } } } }),
    series(req.userId),
  ]);
  const totalInvested = list.reduce((a, h) => a + h.units, 0);
  const annual = list.reduce((a, h) => a + h.annualIncome, 0);
  res.json({
    kycStatus: user.kycStatus,
    stats: {
      totalInvested,
      propertiesOwned: list.length,
      projectedAnnualIncome: annual,
      rentReceived: Number(rent._sum.amount || 0),
      walletBalance: Number(user.walletBalance),
      avgYield: totalInvested ? (annual / totalInvested) * 100 : 0,
    },
    holdings: list,
    byCity: sumBy(list, "city"),
    byCategory: sumBy(list, "category"),
    series: s,
    investments: history.map((i) => ({ id: i.id, kind: i.kind, amountInvested: Number(i.amountInvested), date: i.date, property: i.property })),
  });
}));

router.get("/payouts", wrap(async (req, res) => {
  await accruePayouts(req.userId);
  const [list, held] = await Promise.all([
    prisma.payout.findMany({ where: { userId: req.userId }, orderBy: [{ period: "desc" }, { id: "desc" }], include: { property: { select: { id: true, title: true, city: true, imageUrl: true } } } }),
    holdings(req.userId),
  ]);
  const now = new Date();
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const monthly = new Map();
  for (const p of list) monthly.set(p.period, (monthly.get(p.period) || 0) + Number(p.amount));
  res.json({
    payouts: list.map((p) => ({ id: p.id, period: p.period, amount: Number(p.amount), property: p.property })),
    monthly: [...monthly].map(([month, rent]) => ({ month, rent: Math.round(rent * 100) / 100 })).reverse(),
    total: list.reduce((s, p) => s + Number(p.amount), 0),
    next: { date: next, estimate: held.reduce((s, h) => s + h.annualIncome / 12, 0), items: held.map((h) => ({ propertyId: h.propertyId, title: h.title, city: h.city, amount: h.annualIncome / 12 })) },
  });
}));

router.get("/activity", wrap(async (req, res) => {
  const userId = req.userId;
  const [tx, watch, goals, plans, kyc, lst, q, user] = await Promise.all([
    prisma.transaction.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.watchlist.findMany({ where: { userId }, include: { property: { select: { id: true, title: true } } } }),
    prisma.goal.findMany({ where: { userId } }),
    prisma.autoInvestPlan.findMany({ where: { userId } }),
    prisma.kycSubmission.findMany({ where: { userId } }),
    prisma.listing.findMany({ where: { sellerId: userId }, include: { property: { select: { title: true } } } }),
    prisma.question.findMany({ where: { userId }, include: { property: { select: { id: true, title: true } } } }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);
  const items = [
    ...tx.map((t) => ({ type: t.type, label: t.description, amount: Number(t.amount), at: t.createdAt, link: t.propertyId ? `/property/${t.propertyId}` : "/dashboard/wallet" })),
    ...watch.map((w) => ({ type: "favorite", label: `Saved ${w.property.title}`, at: w.createdAt, link: `/property/${w.property.id}` })),
    ...goals.map((g) => ({ type: "goal", label: `Set a goal: ${g.title}`, at: g.createdAt, link: "/dashboard/goals" })),
    ...plans.map((p) => ({ type: "plan", label: `Created a ${p.frequency} auto-invest plan`, at: p.createdAt, link: "/dashboard/auto-invest" })),
    ...kyc.map((k) => ({ type: "kyc", label: "Sent identity details for verification", at: k.createdAt, link: "/kyc" })),
    ...lst.map((l) => ({ type: "listing", label: `Listed shares of ${l.property.title}`, at: l.createdAt, link: "/dashboard/listings" })),
    ...q.map((x) => ({ type: "question", label: `Asked about ${x.property.title}`, at: x.createdAt, link: `/property/${x.property.id}` })),
    { type: "welcome", label: "Created your account", at: user.createdAt, link: "/dashboard/profile" },
  ].sort((a, b) => b.at - a.at);
  res.json(items.slice(0, 150));
}));

// Yearly statement.
router.get("/report/:year", wrap(async (req, res) => {
  const year = Number(req.params.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new HttpError(400, "Invalid year");
  const range = { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) };
  const [tx, pay, user, held] = await Promise.all([
    prisma.transaction.findMany({ where: { userId: req.userId, createdAt: range }, orderBy: { createdAt: "asc" } }),
    prisma.payout.findMany({ where: { userId: req.userId, period: { startsWith: `${year}-` } }, include: { property: { select: { title: true, city: true } } } }),
    prisma.user.findUnique({ where: { id: req.userId }, select: { name: true, email: true, createdAt: true } }),
    holdings(req.userId),
  ]);
  const total = (type) => tx.filter((t) => t.type === type).reduce((s, t) => s + Number(t.amount), 0);
  const byProperty = new Map();
  for (const p of pay) {
    const cur = byProperty.get(p.propertyId) || { title: p.property.title, city: p.property.city, rent: 0 };
    cur.rent += Number(p.amount);
    byProperty.set(p.propertyId, cur);
  }
  res.json({
    year,
    user,
    totals: {
      deposits: total("deposit"), withdrawals: -total("withdraw"), invested: -total("invest") - total("purchase"),
      sales: total("sale"), bonus: total("bonus"), rent: pay.reduce((s, p) => s + Number(p.amount), 0),
    },
    income: [...byProperty.values()].sort((a, b) => b.rent - a.rent),
    holdings: held,
    transactions: tx.map((t) => ({ ...t, amount: Number(t.amount), balance: Number(t.balance) })),
  });
}));

module.exports = router;
