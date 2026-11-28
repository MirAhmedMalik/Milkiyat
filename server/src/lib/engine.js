// Background work: monthly rental payouts and auto-invest plans.
const prisma = require("./prisma");
const { move } = require("./wallet");
const { notify } = require("./notify");
const { invest, money } = require("./invest");
const { fundingMap } = require("./property");

const periodOf = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
const monthStart = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
const addMonths = (d, n) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));

// Rent for each completed month, on the shares held for that whole month (the
// lower of what was held at its start and its end). Paid once per period.
function duePayouts(rows, yieldPct, now = new Date()) {
  if (!rows.length) return [];
  const thisMonth = monthStart(now);
  const out = [];
  const heldBefore = (date) => rows.reduce((s, r) => (r.date < date ? s + Number(r.amountInvested) : s), 0);
  const first = rows.reduce((m, r) => (r.date < m ? r.date : m), rows[0].date);
  for (let m = addMonths(monthStart(first), 1); m < thisMonth; m = addMonths(m, 1)) {
    const units = Math.min(heldBefore(m), heldBefore(addMonths(m, 1)));
    const amount = Math.round(((units * yieldPct) / 100 / 12) * 100) / 100;
    if (amount >= 0.01) out.push({ period: periodOf(m), amount, paidAt: addMonths(m, 1) });
  }
  return out;
}

async function accruePayouts(userId) {
  const where = userId ? { userId } : undefined;
  const rows = await prisma.investment.findMany({ where, include: { property: { select: { title: true, expectedYield: true } } } });
  const groups = new Map();
  for (const r of rows) {
    const k = `${r.userId}:${r.propertyId}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  const paid = await prisma.payout.findMany({ where, select: { userId: true, propertyId: true, period: true } });
  const done = new Set(paid.map((p) => `${p.userId}:${p.propertyId}:${p.period}`));
  const totals = new Map();

  for (const [k, list] of groups) {
    const { userId: uid, propertyId, property } = list[0];
    for (const d of duePayouts(list, Number(property.expectedYield))) {
      if (done.has(`${k}:${d.period}`)) continue;
      try {
        await prisma.$transaction(async (tx) => {
          await tx.payout.create({ data: { userId: uid, propertyId, period: d.period, amount: d.amount } });
          await move(tx, { userId: uid, type: "payout", amount: d.amount, description: `Rent ${d.period} from ${property.title}`, propertyId });
        });
        totals.set(uid, (totals.get(uid) || 0) + d.amount);
      } catch (err) {
        if (err.code !== "P2002") throw err; // another run already paid this period
      }
    }
  }
  for (const [uid, total] of totals) {
    await notify(uid, { type: "payout", title: "Rental income received", body: `${money(total)} was added to your wallet.`, link: "/dashboard/income" });
  }
  return { users: totals.size, total: [...totals.values()].reduce((a, b) => a + b, 0) };
}

async function pickProperty(plan) {
  if (plan.strategy === "property") return plan.propertyId;
  const list = await prisma.property.findMany({ where: { available: true, ...(plan.strategy === "city" ? { city: plan.city } : {}) } });
  const map = await fundingMap(list.map((p) => p.id));
  const amount = Number(plan.amount);
  const open = list
    .map((p) => {
      const raised = map.get(p.id)?.raised || 0;
      return { p, pct: raised / Number(p.priceTotal), left: Number(p.priceTotal) - raised };
    })
    .filter((x) => x.left >= amount && Number(x.p.minInvestment) <= amount);
  if (!open.length) return null;
  open.sort(plan.strategy === "most_funded" ? (a, b) => b.pct - a.pct : (a, b) => Number(b.p.expectedYield) - Number(a.p.expectedYield));
  return open[0].p.id;
}

async function runPlan(plan) {
  let lastResult;
  let ok = false;
  try {
    const propertyId = await pickProperty(plan);
    if (!propertyId) throw new Error("No open property fits this plan");
    await invest({ userId: plan.userId, propertyId, amount: plan.amount, kind: "auto" });
    const p = await prisma.property.findUnique({ where: { id: propertyId }, select: { title: true } });
    lastResult = `Invested ${money(plan.amount)} in ${p.title}`;
    ok = true;
  } catch (err) {
    lastResult = `Skipped: ${err.status ? err.message : err.message.startsWith("No open") ? err.message : "something went wrong"}`;
    if (!err.status) console.error("plan", plan.id, err.message);
    await notify(plan.userId, { type: "plan", title: "Auto-invest skipped", body: lastResult, link: "/dashboard/auto-invest" });
  }
  const next = new Date();
  if (plan.frequency === "weekly") next.setUTCDate(next.getUTCDate() + 7);
  else next.setUTCMonth(next.getUTCMonth() + 1);
  const updated = await prisma.autoInvestPlan.update({
    where: { id: plan.id },
    data: { nextRun: next, lastResult },
    include: { property: { select: { id: true, title: true } } },
  });
  return { plan: updated, ok };
}

// Claims the plan before running it, so two callers never run it twice.
async function claimAndRun(plan) {
  const hold = new Date(Date.now() + 10 * 60 * 1000);
  const claim = await prisma.autoInvestPlan.updateMany({ where: { id: plan.id, nextRun: plan.nextRun }, data: { nextRun: hold } });
  return claim.count ? runPlan(plan) : null;
}

async function runDuePlans() {
  const due = await prisma.autoInvestPlan.findMany({ where: { active: true, nextRun: { lte: new Date() } } });
  for (const plan of due) await claimAndRun(plan);
}

function start() {
  const tick = async () => {
    try {
      await accruePayouts();
      await runDuePlans();
    } catch (err) {
      console.error("engine:", err.message);
    }
  };
  setTimeout(tick, 3000);
  setInterval(tick, 60 * 60 * 1000).unref();
}

module.exports = { accruePayouts, duePayouts, claimAndRun, runDuePlans, start };
