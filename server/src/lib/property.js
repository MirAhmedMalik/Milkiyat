const prisma = require("./prisma");

// One query for the funding of any number of properties.
async function fundingMap(ids) {
  const rows = await prisma.investment.groupBy({
    by: ["propertyId", "userId"],
    where: ids ? { propertyId: { in: ids } } : undefined,
    _sum: { amountInvested: true },
  });
  const map = new Map();
  for (const r of rows) {
    const held = Number(r._sum.amountInvested);
    const cur = map.get(r.propertyId) || { raised: 0, investors: 0 };
    cur.raised += held;
    if (held > 0.004) cur.investors += 1;
    map.set(r.propertyId, cur);
  }
  return map;
}

function serialize(p, f = { raised: 0, investors: 0 }) {
  const priceTotal = Number(p.priceTotal);
  return {
    id: p.id,
    title: p.title,
    city: p.city,
    priceTotal,
    minInvestment: Number(p.minInvestment),
    expectedYield: Number(p.expectedYield),
    imageUrl: p.imageUrl,
    gallery: p.gallery,
    description: p.description,
    createdAt: p.createdAt,
    listingType: p.listingType,
    category: p.category,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    area: p.area,
    amenities: p.amenities,
    rating: Number(p.rating),
    featured: p.featured,
    available: p.available,
    lat: p.lat,
    lng: p.lng,
    yearBuilt: p.yearBuilt,
    occupancy: p.occupancy,
    raised: Math.round(f.raised * 100) / 100,
    remaining: Math.max(0, Math.round((priceTotal - f.raised) * 100) / 100),
    percentFunded: Math.min(100, (f.raised / priceTotal) * 100),
    investorCount: f.investors,
  };
}

async function serializeMany(list) {
  const map = await fundingMap(list.map((p) => p.id));
  return list.map((p) => serialize(p, map.get(p.id)));
}

const serializeOne = async (p) => (await serializeMany([p]))[0];

module.exports = { fundingMap, serialize, serializeMany, serializeOne };
