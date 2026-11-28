const prisma = require("./prisma");
const { notify } = require("./notify");

async function fire(alert, title, body, propertyId) {
  const r = await prisma.alert.updateMany({
    where: { id: alert.id, active: true },
    data: { active: alert.type === "new_in_city", firedAt: new Date() },
  });
  if (r.count) await notify(alert.userId, { type: "alert", title, body, link: `/property/${propertyId}` });
}

async function checkFundingAlerts(property, before, after) {
  const alerts = await prisma.alert.findMany({ where: { type: "funding_above", propertyId: property.id, active: true } });
  for (const a of alerts) {
    if (after >= a.threshold) await fire(a, "Funding alert", `${property.title} is now ${after.toFixed(1)}% funded.`, property.id);
  }
  if (before < 100 && after >= 99.9999) {
    const owners = await prisma.investment.findMany({ where: { propertyId: property.id }, distinct: ["userId"], select: { userId: true } });
    for (const o of owners) {
      await notify(o.userId, { type: "funding", title: "Fully funded", body: `${property.title} just reached 100% funding.`, link: `/property/${property.id}` });
    }
  }
}

async function checkYieldAlerts(property) {
  const y = Number(property.expectedYield);
  const alerts = await prisma.alert.findMany({ where: { type: "yield_above", propertyId: property.id, active: true } });
  for (const a of alerts) {
    if (y >= a.threshold) await fire(a, "Yield alert", `${property.title} now projects ${y.toFixed(1)}% a year.`, property.id);
  }
}

async function checkCityAlerts(property) {
  const alerts = await prisma.alert.findMany({ where: { type: "new_in_city", city: property.city, active: true } });
  for (const a of alerts) await fire(a, `New in ${property.city}`, `${property.title} was just listed.`, property.id);
}

module.exports = { checkFundingAlerts, checkYieldAlerts, checkCityAlerts };
