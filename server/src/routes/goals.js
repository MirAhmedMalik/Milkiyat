const router = require("express").Router();
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, parse, id, HttpError } = require("../lib/http");
const { holdings } = require("../lib/portfolio");

router.use(verifyAuth);

const body = z.object({
  title: z.string({ error: "Name your goal" }).trim().min(2, "Name your goal").max(60),
  icon: z.enum(["target", "home", "education", "hajj", "retirement", "wedding", "car"]).default("target"),
  targetAmount: z.number({ error: "Enter a target amount" }).min(10, "The target must be at least $10").max(1e9),
  monthly: z.number().min(0).max(1e7).default(0),
  allocation: z.number().int().min(1, "Allocate at least 1%").max(100),
  targetDate: z.coerce.date({ error: "Pick a target date" }),
});

async function checkAllocation(userId, allocation, exceptId) {
  const others = await prisma.goal.aggregate({ where: { userId, ...(exceptId ? { id: { not: exceptId } } : {}) }, _sum: { allocation: true } });
  const left = 100 - (others._sum.allocation || 0);
  if (allocation > left) throw new HttpError(400, left > 0 ? `Only ${left}% of your portfolio is free to assign` : "Your whole portfolio is already assigned to goals");
}

router.get("/", wrap(async (req, res) => {
  const [list, held] = await Promise.all([prisma.goal.findMany({ where: { userId: req.userId }, orderBy: { targetDate: "asc" } }), holdings(req.userId)]);
  const value = held.reduce((s, h) => s + h.units, 0);
  const avgYield = value ? (held.reduce((s, h) => s + h.annualIncome, 0) / value) * 100 : 9;
  res.json({
    portfolioValue: value,
    avgYield,
    goals: list.map((g) => ({ ...g, targetAmount: Number(g.targetAmount), monthly: Number(g.monthly), current: (value * g.allocation) / 100 })),
  });
}));

router.post("/", wrap(async (req, res) => {
  const data = parse(body, req.body);
  if (data.targetDate <= new Date()) throw new HttpError(400, "Pick a date in the future");
  await checkAllocation(req.userId, data.allocation);
  res.status(201).json(await prisma.goal.create({ data: { ...data, userId: req.userId } }));
}));

router.put("/:id", wrap(async (req, res) => {
  const goalId = id(req.params.id);
  const data = parse(body, req.body);
  await checkAllocation(req.userId, data.allocation, goalId);
  const r = await prisma.goal.updateMany({ where: { id: goalId, userId: req.userId }, data });
  if (!r.count) throw new HttpError(404, "Goal not found");
  res.json({ success: true });
}));

router.delete("/:id", wrap(async (req, res) => {
  await prisma.goal.deleteMany({ where: { id: id(req.params.id), userId: req.userId } });
  res.json({ success: true });
}));

module.exports = router;
