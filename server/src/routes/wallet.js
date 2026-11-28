const router = require("express").Router();
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, parse } = require("../lib/http");
const { move } = require("../lib/wallet");
const { notify } = require("../lib/notify");
const { money } = require("../lib/invest");

router.use(verifyAuth);

router.get("/", wrap(async (req, res) => {
  const [user, list, sums] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.userId }, select: { walletBalance: true } }),
    prisma.transaction.findMany({ where: { userId: req.userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 500 }),
    prisma.transaction.groupBy({ by: ["type"], where: { userId: req.userId }, _sum: { amount: true } }),
  ]);
  res.json({
    balance: Number(user.walletBalance),
    totals: Object.fromEntries(sums.map((s) => [s.type, Number(s._sum.amount)])),
    transactions: list.map((t) => ({ ...t, amount: Number(t.amount), balance: Number(t.balance) })),
  });
}));

const amount = (max) => z.object({
  amount: z.number({ error: "Enter a valid amount" }).min(1, "The minimum is $1").max(max, `The maximum is ${money(max)} at a time`),
  method: z.string().trim().max(40).optional(),
});

// No payment provider is connected: these move simulated money only.
router.post("/deposit", wrap(async (req, res) => {
  const d = parse(amount(25000), req.body);
  const t = await prisma.$transaction((tx) => move(tx, { userId: req.userId, type: "deposit", amount: d.amount, description: `Demo deposit via ${d.method || "bank transfer"}` }));
  await notify(req.userId, { type: "wallet", title: "Funds added", body: `${money(d.amount)} of demo funds is in your wallet.`, link: "/dashboard/wallet" });
  res.status(201).json({ balance: Number(t.balance) });
}));

router.post("/withdraw", wrap(async (req, res) => {
  const d = parse(amount(25000), req.body);
  const t = await prisma.$transaction((tx) => move(tx, { userId: req.userId, type: "withdraw", amount: -d.amount, description: `Demo withdrawal to ${d.method || "bank account"}` }));
  await notify(req.userId, { type: "wallet", title: "Withdrawal recorded", body: `${money(d.amount)} left your demo wallet.`, link: "/dashboard/wallet" });
  res.status(201).json({ balance: Number(t.balance) });
}));

module.exports = router;
