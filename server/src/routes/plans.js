const router = require("express").Router();
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, parse, id, HttpError } = require("../lib/http");
const { claimAndRun } = require("../lib/engine");

router.use(verifyAuth);

const include = { property: { select: { id: true, title: true } } };
const out = (p) => ({ ...p, amount: Number(p.amount) });

router.get("/", wrap(async (req, res) => {
  const list = await prisma.autoInvestPlan.findMany({ where: { userId: req.userId }, orderBy: { createdAt: "desc" }, include });
  res.json(list.map(out));
}));

router.post("/", wrap(async (req, res) => {
  const data = parse(z.object({
    strategy: z.enum(["property", "city", "highest_yield", "most_funded"]),
    propertyId: z.number().int().optional(),
    city: z.string().trim().max(60).optional(),
    amount: z.number({ error: "Enter an amount" }).min(5, "The minimum is $5").max(10000, "The maximum is $10,000"),
    frequency: z.enum(["weekly", "monthly"]),
  }), req.body);
  if (data.strategy === "property") {
    const p = data.propertyId && (await prisma.property.findUnique({ where: { id: data.propertyId } }));
    if (!p) throw new HttpError(400, "Choose a property");
    if (data.amount < Number(p.minInvestment)) throw new HttpError(400, `The minimum for this property is $${Number(p.minInvestment)}`);
  }
  if (data.strategy === "city" && !data.city) throw new HttpError(400, "Choose a city");
  const nextRun = new Date();
  if (data.frequency === "weekly") nextRun.setUTCDate(nextRun.getUTCDate() + 7);
  else nextRun.setUTCMonth(nextRun.getUTCMonth() + 1);
  const plan = await prisma.autoInvestPlan.create({
    data: {
      userId: req.userId, strategy: data.strategy, amount: data.amount, frequency: data.frequency, nextRun,
      propertyId: data.strategy === "property" ? data.propertyId : null,
      city: data.strategy === "city" ? data.city : null,
    },
    include,
  });
  res.status(201).json(out(plan));
}));

async function mine(req) {
  const plan = await prisma.autoInvestPlan.findFirst({ where: { id: id(req.params.id), userId: req.userId } });
  if (!plan) throw new HttpError(404, "Plan not found");
  return plan;
}

router.patch("/:id", wrap(async (req, res) => {
  const plan = await mine(req);
  const { active } = parse(z.object({ active: z.boolean() }), req.body);
  const data = { active };
  // Resuming a long-paused plan should not fire immediately.
  if (active && plan.nextRun < new Date()) {
    const n = new Date();
    n.setUTCDate(n.getUTCDate() + (plan.frequency === "weekly" ? 7 : 30));
    data.nextRun = n;
  }
  res.json(out(await prisma.autoInvestPlan.update({ where: { id: plan.id }, data, include })));
}));

router.post("/:id/run", wrap(async (req, res) => {
  const r = await claimAndRun(await mine(req));
  if (!r) throw new HttpError(409, "This plan is already running");
  res.json({ ok: r.ok, plan: out(r.plan) });
}));

router.delete("/:id", wrap(async (req, res) => {
  await prisma.autoInvestPlan.deleteMany({ where: { id: id(req.params.id), userId: req.userId } });
  res.json({ success: true });
}));

module.exports = router;
