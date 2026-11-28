const prisma = require("./prisma");
const { HttpError } = require("./http");
const { move } = require("./wallet");
const { notify } = require("./notify");
const { checkFundingAlerts } = require("./alerts");
const { UNVERIFIED_LIMIT } = require("./env");

const REFERRAL_BONUS = 5;
const money = (n) => `$${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

// Throws when an unverified user would go past the limit. Call it after the
// user row is locked (that is, after move) so the total cannot change under it.
async function checkLimit(tx, userId, value) {
  const user = await tx.user.findUnique({ where: { id: userId } });
  const before = await tx.investment.aggregate({
    where: { userId, kind: { not: "resale_sell" } },
    _sum: { amountInvested: true },
    _count: true,
  });
  if (user.kycStatus !== "verified" && Number(before._sum.amountInvested || 0) + value > UNVERIFIED_LIMIT) {
    throw new HttpError(403, `Verify your identity to invest more than ${money(UNVERIFIED_LIMIT)} in total`);
  }
  return { user, first: before._count === 0 };
}

// Buy shares of a property with wallet balance. Locking the property row makes
// simultaneous buyers queue up, so it can never be funded past 100%.
async function invest({ userId, propertyId, amount, kind = "buy" }) {
  const value = Math.round(Number(amount) * 100) / 100;
  if (!Number.isFinite(value) || value <= 0) throw new HttpError(400, "Enter a valid amount");

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Property" WHERE id = ${propertyId} FOR UPDATE`;
    const property = await tx.property.findUnique({ where: { id: propertyId } });
    if (!property) throw new HttpError(404, "Property not found");
    if (!property.available) throw new HttpError(400, "This property is not open for investment right now");

    const agg = await tx.investment.aggregate({ where: { propertyId }, _sum: { amountInvested: true } });
    const raised = Number(agg._sum.amountInvested || 0);
    const priceTotal = Number(property.priceTotal);
    const remaining = Math.round((priceTotal - raised) * 100) / 100;
    if (remaining <= 0) throw new HttpError(400, "This property is already fully funded");
    if (value > remaining) throw new HttpError(400, `Only ${money(remaining)} is left in this property`);
    const min = Math.min(Number(property.minInvestment), remaining);
    if (value < min) throw new HttpError(400, `The minimum for this property is ${money(min)}`);

    await move(tx, { userId, type: "invest", amount: -value, description: `Invested in ${property.title}`, propertyId });
    const { user, first } = await checkLimit(tx, userId, value);
    const investment = await tx.investment.create({ data: { userId, propertyId, amountInvested: value, kind } });

    let referrerId = null;
    if (first && user.referredById) {
      referrerId = user.referredById;
      await move(tx, { userId, type: "bonus", amount: REFERRAL_BONUS, description: "Welcome bonus for joining with an invite" });
      await move(tx, { userId: referrerId, type: "bonus", amount: REFERRAL_BONUS, description: "Referral bonus: a friend made their first investment" });
    }
    return { investment, property, referrerId, before: (raised / priceTotal) * 100, after: ((raised + value) / priceTotal) * 100 };
  }, { timeout: 15000 });

  await notify(userId, {
    type: "invest",
    title: "Investment confirmed",
    body: `You now own ${money(value)} more of ${result.property.title}.`,
    link: "/dashboard/portfolio",
  });
  if (result.referrerId) {
    await notify(result.referrerId, {
      type: "bonus",
      title: "Referral bonus earned",
      body: `A friend made their first investment. ${money(REFERRAL_BONUS)} was added to your wallet.`,
      link: "/dashboard/wallet",
    });
  }
  await checkFundingAlerts(result.property, result.before, result.after).catch((e) => console.error("alerts:", e.message));
  return result.investment;
}

module.exports = { invest, checkLimit, money, REFERRAL_BONUS };
