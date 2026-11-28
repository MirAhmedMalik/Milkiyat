const prisma = require("./prisma");

// What a user owns now: share movements summed per property, less anything
// currently offered on the resale market.
async function holdings(userId, db = prisma) {
  const [rows, open] = await Promise.all([
    db.investment.findMany({ where: { userId }, include: { property: true }, orderBy: { date: "asc" } }),
    db.listing.groupBy({ by: ["propertyId"], where: { sellerId: userId, status: "open" }, _sum: { units: true } }),
  ]);
  const listed = new Map(open.map((o) => [o.propertyId, Number(o._sum.units)]));
  const map = new Map();
  for (const r of rows) {
    const h = map.get(r.propertyId) || { property: r.property, units: 0, firstDate: r.date };
    h.units += Number(r.amountInvested);
    map.set(r.propertyId, h);
  }
  return [...map.values()]
    .filter((h) => h.units > 0.004)
    .map((h) => {
      const units = Math.round(h.units * 100) / 100;
      const onSale = listed.get(h.property.id) || 0;
      const y = Number(h.property.expectedYield);
      return {
        propertyId: h.property.id,
        title: h.property.title,
        city: h.property.city,
        category: h.property.category,
        imageUrl: h.property.imageUrl,
        priceTotal: Number(h.property.priceTotal),
        expectedYield: y,
        units,
        listed: onSale,
        sellable: Math.round((units - onSale) * 100) / 100,
        percentOwnership: (units / Number(h.property.priceTotal)) * 100,
        annualIncome: units * (y / 100),
        since: h.firstDate,
      };
    })
    .sort((a, b) => b.units - a.units);
}

module.exports = { holdings };
