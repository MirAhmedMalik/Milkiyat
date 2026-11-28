// Fills an empty database with demo listings, investors and one demo account
// with a year of history. Safe to run again: it never duplicates or overwrites
// anything a person created.
const { JWT_SECRET: _ } = require("../src/lib/env");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const prisma = require("../src/lib/prisma");
const { duePayouts } = require("../src/lib/engine");

// Demo logins for local use. Override with env vars; never used in production.
const DEMO = { email: "demo@milkiyat.tech", password: process.env.DEMO_PASSWORD || "demo1234" };
const ADMIN = { email: "admin@milkiyat.tech", password: process.env.ADMIN_PASSWORD || "admin1234" };

// Deterministic random numbers, so seeding always gives the same listings.
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rand, arr) => arr[Math.floor(rand() * arr.length)];
const range = (rand, [min, max]) => (min === max ? min : min + Math.floor(rand() * (max - min + 1)));

const img = (id) => `https://images.unsplash.com/photo-${id}?w=1200&q=75&auto=format&fit=crop`;
const PHOTOS = {
  Apartment: ["1545324418-cc1a3fa10c00", "1522708323590-d24dbb6b0267", "1502672260266-1c1ef2d93688", "1493809842364-78817add7ffb", "1600607687939-ce8a6c25118c", "1600210492486-724fe5c67fb0"],
  House: ["1570129477492-45c003edd2be", "1600047509807-ba8f99d2cdde", "1583608205776-bfd35f0d9f83", "1605276374104-dee2a0ed3cd6", "1628744448840-55bdb2497bd4", "1600566753190-17f0baa2a6c3"],
  Villa: ["1613490493576-7fde63acd811", "1512917774080-9991f1c4c750", "1580587771525-78b9dba3b914", "1600596542815-ffad4c1539a9", "1564013799919-ab600027ffc6", "1582268611958-ebfd161ef9cf"],
  "Commercial Plot": ["1486406146926-c627a92ad1ab", "1497366811353-6870744d04b2", "1497366216548-37526070297c", "1524758631624-e2822e304c36"],
  "Residential Plot": ["1500382017468-9049fed747ef", "1500076656116-558758c991c1"],
};
const INTERIORS = ["1507089947368-19c1da9775ae", "1560448204-e02f11c3d0e2", "1560185007-cde436f6a4d0", "1600585152220-90363fe7e115", "1600210492486-724fe5c67fb0", "1600607687939-ce8a6c25118c"];
const OFFICES = ["1497366811353-6870744d04b2", "1497366216548-37526070297c", "1524758631624-e2822e304c36"];

const CITIES = [
  { city: "Lahore", at: [31.5204, 74.3587], areas: ["Gulberg III", "DHA Phase 6", "Bahria Town", "Model Town", "Johar Town", "Wapda Town", "Askari 11", "Iqbal Town", "Cavalry Ground", "Township"] },
  { city: "Karachi", at: [24.8807, 67.0611], areas: ["Clifton", "DHA Phase 8", "Bahria Town Karachi", "Gulshan-e-Iqbal", "North Nazimabad", "Malir Cantonment", "Korangi", "Saddar"] },
  { city: "Islamabad", at: [33.6844, 73.0479], areas: ["F-7 Markaz", "E-11", "Bahria Town Islamabad", "DHA Phase 2", "Blue Area", "G-10", "G-13", "Soan Garden"] },
  { city: "Rawalpindi", at: [33.5651, 73.0169], areas: ["Bahria Town Rawalpindi", "Askari 14", "Chaklala Scheme 3", "Satellite Town", "Adiala Road"] },
  { city: "Faisalabad", at: [31.4504, 73.135], areas: ["Kohinoor City", "Susan Road", "Jaranwala Road", "Millat Town"] },
  { city: "Multan", at: [30.1575, 71.5249], areas: ["Cantt", "Gulgasht Colony", "Shah Rukn-e-Alam Colony", "Bosan Road"] },
  { city: "Peshawar", at: [34.0151, 71.5249], areas: ["Hayatabad", "University Town", "Warsak Road"] },
  { city: "Sialkot", at: [32.4945, 74.5229], areas: ["Cantt", "Model Town", "Paris Road"] },
];

const PROFILES = [
  { category: "Apartment", listingType: "Buy", words: ["Residency", "Heights", "Apartments"], beds: [1, 3], baths: [1, 2], area: [650, 1500], pool: ["Parking", "Security", "Balcony", "Furnished"], blurb: (a) => `A well-managed apartment block in ${a}, popular with young professionals and small families for its steady occupancy and manageable service charges.` },
  { category: "Apartment", listingType: "Rent", words: ["Suites", "Residency", "Apartments"], beds: [1, 2], baths: [1, 2], area: [500, 1100], pool: ["Furnished", "Parking", "Security"], blurb: (a) => `Rental-focused units in ${a}, with furnished options that stay in demand from tenants relocating for work.` },
  { category: "House", listingType: "Buy", words: ["Villas", "Homes", "Court"], beds: [3, 5], baths: [2, 4], area: [1400, 3200], pool: ["Parking", "Garden", "Security", "Balcony"], blurb: (a) => `Single-family homes in ${a} with private gardens and dedicated parking, in a well-established neighbourhood with long-term tenants.` },
  { category: "Villa", listingType: "Buy", words: ["Villas", "Estate", "Manor"], beds: [4, 6], baths: [3, 5], area: [2200, 4200], pool: ["Pool", "Garden", "Security", "Parking", "Balcony"], blurb: (a) => `Gated villas in ${a} with round-the-clock security and shared recreational facilities that keep tenant turnover low.` },
  { category: "Commercial Plot", listingType: "Buy", words: ["Plaza", "Business Bay", "Commercial Center"], beds: [0, 0], baths: [1, 2], area: [1800, 5000], pool: ["Parking", "Security"], blurb: (a) => `Ground-floor retail and upper-floor offices in the commercial corridor of ${a}, with several tenants to spread leasing risk.` },
  { category: "Residential Plot", listingType: "Buy", words: ["Enclave", "Gardens", "Block"], beds: [0, 0], baths: [0, 0], area: [2000, 6000], pool: ["Security"], blurb: (a) => `A developed residential plot in ${a}, ready for construction, in a scheme with paved roads and utility connections in place.` },
];

const HANDWRITTEN = [
  { title: "Gulberg Grande Residencia — Lahore", city: "Lahore", priceTotal: 420000, minInvestment: 10, expectedYield: 9.2, photo: "1600585154340-be6161a56a0c", description: "Premium apartment block in the heart of Gulberg III. High rental demand from corporate tenants keeps occupancy strong through the year.", listingType: "Buy", category: "Apartment", bedrooms: 3, bathrooms: 2, area: 1450, amenities: ["Parking", "Security", "Balcony"], rating: 4.6, featured: true },
  { title: "DHA Phase 6 Commercial Plaza — Lahore", city: "Lahore", priceTotal: 680000, minInvestment: 25, expectedYield: 8.7, photo: "1486406146926-c627a92ad1ab", description: "Ground-floor retail and upper-floor offices in a fast-growing commercial corridor of DHA.", listingType: "Buy", category: "Commercial Plot", bedrooms: 0, bathrooms: 2, area: 3200, amenities: ["Parking", "Security"], rating: 4.4, featured: true },
  { title: "Sea View Residences — Karachi", city: "Karachi", priceTotal: 510000, minInvestment: 15, expectedYield: 10.4, photo: "1600596542815-ffad4c1539a9", description: "Beachfront apartments on the Sea View strip in Clifton, with strong short-stay rental income in peak season.", listingType: "Rent", category: "Apartment", bedrooms: 2, bathrooms: 2, area: 1100, amenities: ["Furnished", "Parking", "Security", "Balcony"], rating: 4.8, featured: true },
  { title: "Bahria Town Karachi — Villa Block", city: "Karachi", priceTotal: 375000, minInvestment: 5, expectedYield: 7.8, photo: "1580587771525-78b9dba3b914", description: "Gated villas with full community amenities: security, parks and a mosque. A steady long-term tenant base.", listingType: "Buy", category: "Villa", bedrooms: 4, bathrooms: 3, area: 2600, amenities: ["Pool", "Garden", "Security", "Parking"], rating: 4.5, featured: true },
  { title: "F-7 Markaz Office Tower — Islamabad", city: "Islamabad", priceTotal: 780000, minInvestment: 50, expectedYield: 6.5, photo: "1497366811353-6870744d04b2", description: "Grade-A office space in a premier commercial district of Islamabad, minutes from the diplomatic enclave.", listingType: "Buy", category: "Commercial Plot", bedrooms: 0, bathrooms: 4, area: 4800, amenities: ["Parking", "Security"], rating: 4.3, featured: false },
  { title: "Kohinoor City Apartments — Faisalabad", city: "Faisalabad", priceTotal: 220000, minInvestment: 5, expectedYield: 11.0, photo: "1545324418-cc1a3fa10c00", description: "Modern mid-rise in a growing residential corridor of Faisalabad, with rental demand from textile executives.", listingType: "Buy", category: "Apartment", bedrooms: 2, bathrooms: 1, area: 950, amenities: ["Parking", "Balcony"], rating: 4.2, featured: true },
];

function extras(rand, p, n, photo) {
  const c = CITIES.find((x) => x.city === p.city).at;
  const set = PHOTOS[p.category];
  const k = Math.floor(n / PROFILES.length) + (p.listingType === "Rent" ? 3 : 0);
  const main = photo || set[k % set.length];
  const inside = p.category === "Residential Plot" ? set : p.category === "Commercial Plot" ? OFFICES : INTERIORS;
  const gallery = [main, set[(k + 1) % set.length], inside[n % inside.length], inside[(n + 1) % inside.length], inside[(n + 2) % inside.length]];
  return {
    imageUrl: img(main),
    gallery: [...new Set(gallery)].slice(0, 4).map(img),
    lat: Math.round((c[0] + (rand() - 0.5) * 0.12) * 1e5) / 1e5,
    lng: Math.round((c[1] + (rand() - 0.5) * 0.12) * 1e5) / 1e5,
    yearBuilt: p.category === "Residential Plot" ? null : 2008 + Math.floor(rand() * 16),
    occupancy: p.category === "Residential Plot" ? 0 : 82 + Math.floor(rand() * 17),
  };
}

function buildProperties() {
  const rand = mulberry32(20260903);
  const geo = mulberry32(777);
  const rows = HANDWRITTEN.map(({ photo, ...p }, i) => ({ ...p, available: true, ...extras(geo, p, i, photo) }));
  let n = 0;
  for (const { city, areas } of CITIES) {
    for (const area of areas) {
      const f = PROFILES[n % PROFILES.length];
      const title = `${area} ${pick(rand, f.words)} — ${city}`;
      const bedrooms = range(rand, f.beds);
      const bathrooms = range(rand, f.baths);
      const size = range(rand, f.area);
      const p = {
        title, city, bedrooms, bathrooms, area: size,
        priceTotal: Math.round((size * (80 + rand() * 220)) / 1000) * 1000,
        minInvestment: pick(rand, [5, 10, 15, 20, 25, 50]),
        expectedYield: Math.round((6 + rand() * 6) * 10) / 10,
        amenities: f.pool.filter(() => rand() > 0.45),
        rating: Math.round((3.7 + rand() * 1.3) * 10) / 10,
        featured: rand() > 0.82,
        available: rand() > 0.08,
        description: f.blurb(area),
        listingType: f.listingType,
        category: f.category,
      };
      rows.push({ ...p, ...extras(geo, p, n) });
      n++;
    }
  }
  return rows;
}

const code = () => crypto.randomBytes(4).toString("hex").toUpperCase();
const daysAgo = (d) => new Date(Date.now() - d * 86400000);

async function seedInvestors(properties) {
  const names = ["Ayesha Khan", "Bilal Ahmed", "Fatima Noor", "Hamza Malik", "Sana Iqbal", "Usman Tariq", "Zainab Raza", "Omar Farooq"];
  const users = [];
  for (const [i, name] of names.entries()) {
    const email = `investor${i + 1}@demo.milkiyat.test`;
    let u = await prisma.user.findUnique({ where: { email } });
    if (!u) {
      // A random password nobody knows: these accounts cannot be logged in to.
      u = await prisma.user.create({ data: { name, email, passwordHash: await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 8), referralCode: code(), kycStatus: "verified", createdAt: daysAgo(60) } });
    }
    users.push(u);
  }
  if (await prisma.investment.count({ where: { userId: { in: users.map((u) => u.id) } } })) return users;

  const rand = mulberry32(4242);
  const rows = [];
  for (const [i, p] of properties.entries()) {
    const full = i % 13 === 7;
    const goal = Number(p.priceTotal) * (full ? 1 : 0.08 + rand() * 0.8);
    const crowd = 3 + Math.floor(rand() * 5);
    let left = Math.round(goal);
    for (let k = 0; k < crowd && left > 0; k++) {
      const part = k === crowd - 1 ? left : Math.max(1, Math.round(left * (0.15 + rand() * 0.4)));
      rows.push({ userId: users[(i + k) % users.length].id, propertyId: p.id, amountInvested: part, date: daysAgo(2 + rand() * 22) });
      left -= part;
    }
  }
  await prisma.investment.createMany({ data: rows });
  return users;
}

async function seedListings(users) {
  if (await prisma.listing.count()) return;
  const rand = mulberry32(99);
  const rows = await prisma.investment.findMany({ where: { userId: { in: users.map((u) => u.id) } }, orderBy: { id: "asc" } });
  const seen = new Set();
  for (const r of rows) {
    if (seen.size >= 9) break;
    if (seen.has(r.propertyId) || rand() > 0.25) continue;
    seen.add(r.propertyId);
    const units = Math.min(Number(r.amountInvested), pick(rand, [25, 50, 100, 150, 250, 400]));
    await prisma.listing.create({ data: { sellerId: r.userId, propertyId: r.propertyId, units, askPrice: Math.round(units * (0.93 + rand() * 0.15) * 100) / 100, createdAt: daysAgo(rand() * 10) } });
  }
}

// Plays the demo account's year in date order so every running balance adds up.
async function seedDemoHistory(user, properties) {
  if (await prisma.transaction.count({ where: { userId: user.id } })) return;
  const find = (t) => properties.find((p) => p.title.startsWith(t));
  const buys = [
    [345, find("Gulberg Grande"), 600], [318, find("Sea View"), 450], [270, find("Kohinoor City Apartments"), 800],
    [214, find("Bahria Town Karachi — Villa"), 350], [160, find("F-7 Markaz Office"), 500], [98, find("Gulberg Grande"), 400], [35, find("DHA Phase 6 Commercial"), 300],
  ].filter((b) => b[1] && Number(b[1].priceTotal) > 0);

  const events = [
    { at: daysAgo(350), type: "deposit", amount: 1500, description: "Demo deposit via bank transfer" },
    { at: daysAgo(275), type: "deposit", amount: 1200, description: "Demo deposit via JazzCash" },
    { at: daysAgo(165), type: "deposit", amount: 1000, description: "Demo deposit via bank transfer" },
    { at: daysAgo(40), type: "deposit", amount: 900, description: "Demo deposit via Easypaisa" },
    { at: daysAgo(12), type: "withdraw", amount: -200, description: "Demo withdrawal to bank account" },
  ];
  const byProperty = new Map();
  for (const [d, p, amount] of buys) {
    const row = { userId: user.id, propertyId: p.id, amountInvested: amount, date: daysAgo(d) };
    await prisma.investment.create({ data: row });
    events.push({ at: row.date, type: "invest", amount: -amount, description: `Invested in ${p.title}`, propertyId: p.id });
    if (!byProperty.has(p.id)) byProperty.set(p.id, { p, rows: [] });
    byProperty.get(p.id).rows.push(row);
  }
  for (const { p, rows } of byProperty.values()) {
    for (const d of duePayouts(rows, Number(p.expectedYield))) {
      await prisma.payout.create({ data: { userId: user.id, propertyId: p.id, period: d.period, amount: d.amount, createdAt: d.paidAt } });
      events.push({ at: d.paidAt, type: "payout", amount: d.amount, description: `Rent ${d.period} from ${p.title}`, propertyId: p.id });
    }
  }
  events.sort((a, b) => a.at - b.at);
  let balance = 0;
  for (const e of events) {
    balance = Math.round((balance + e.amount) * 100) / 100;
    await prisma.transaction.create({ data: { userId: user.id, type: e.type, amount: e.amount, balance, description: e.description, propertyId: e.propertyId || null, createdAt: e.at } });
  }
  await prisma.user.update({ where: { id: user.id }, data: { walletBalance: { increment: balance } } });

  const inYears = (n) => new Date(Date.now() + n * 365 * 86400000);
  await prisma.goal.createMany({ data: [
    { userId: user.id, title: "House down payment", icon: "home", targetAmount: 12000, monthly: 150, allocation: 60, targetDate: inYears(4) },
    { userId: user.id, title: "Hajj savings", icon: "hajj", targetAmount: 4000, monthly: 60, allocation: 40, targetDate: inYears(2) },
  ] });
  const nextRun = daysAgo(-18);
  await prisma.autoInvestPlan.create({ data: { userId: user.id, strategy: "highest_yield", amount: 25, frequency: "monthly", nextRun } });
  await prisma.alert.create({ data: { userId: user.id, type: "new_in_city", city: "Lahore" } });
  const saved = properties.filter((p) => !byProperty.has(p.id)).slice(0, 4);
  await prisma.watchlist.createMany({ data: saved.map((p) => ({ userId: user.id, propertyId: p.id })), skipDuplicates: true });
  await prisma.notification.createMany({ data: [
    { userId: user.id, type: "welcome", title: "Welcome to Milkiyat", body: "This is a demo account with a year of sample history.", link: "/dashboard", createdAt: daysAgo(350), read: true },
    { userId: user.id, type: "invest", title: "Investment confirmed", body: "You now own $300 more of DHA Phase 6 Commercial Plaza — Lahore.", link: "/dashboard/portfolio", createdAt: daysAgo(35) },
    { userId: user.id, type: "wallet", title: "Withdrawal recorded", body: "$200 left your demo wallet.", link: "/dashboard/wallet", createdAt: daysAgo(12) },
  ] });
  await prisma.ticket.create({ data: { userId: user.id, subject: "How are monthly payouts worked out?", category: "Payouts", status: "answered", createdAt: daysAgo(20), messages: { create: [
    { body: "Hi, how do you calculate the rent I get each month?", createdAt: daysAgo(20) },
    { body: "Your shares times the property yield, divided by twelve, for each full month you hold them. You can see every payout under Income.", fromStaff: true, createdAt: daysAgo(19) },
  ] } } });
}

async function main() {
  if (process.env.NODE_ENV === "production" && !(process.env.ADMIN_PASSWORD && process.env.DEMO_PASSWORD)) {
    throw new Error("Set ADMIN_PASSWORD and DEMO_PASSWORD before seeding in production.");
  }
  for (const row of buildProperties()) {
    const { title, ...rest } = row;
    // On an older database, fill in only the new columns.
    const fresh = { gallery: rest.gallery, lat: rest.lat, lng: rest.lng, yearBuilt: rest.yearBuilt, occupancy: rest.occupancy, imageUrl: rest.imageUrl };
    const found = await prisma.property.findUnique({ where: { title } });
    if (!found) await prisma.property.create({ data: row });
    else if (found.lat === null) await prisma.property.update({ where: { title }, data: fresh });
  }
  const properties = await prisma.property.findMany({ orderBy: { id: "asc" } });

  const demo = await prisma.user.upsert({
    where: { email: DEMO.email },
    update: { passwordHash: await bcrypt.hash(DEMO.password, 10) },
    create: { name: "Demo Investor", email: DEMO.email, passwordHash: await bcrypt.hash(DEMO.password, 10), kycStatus: "verified", referralCode: "DEMO2026", createdAt: daysAgo(351) },
  });
  await prisma.user.upsert({
    where: { email: ADMIN.email },
    update: {},
    create: { name: "Milkiyat Admin", email: ADMIN.email, passwordHash: await bcrypt.hash(ADMIN.password, 10), role: "admin", kycStatus: "verified", referralCode: code() },
  });
  // Demo history first, so its buys are never blocked by a full property.
  await seedDemoHistory(demo, properties);
  const users = await seedInvestors(properties.filter((p) => p.available));
  await seedListings(users);

  // Guard: no property may end up funded past 100%.
  for (const p of properties) {
    const s = await prisma.investment.aggregate({ where: { propertyId: p.id }, _sum: { amountInvested: true } });
    const over = Number(s._sum.amountInvested || 0) - Number(p.priceTotal);
    if (over > 0) {
      const big = await prisma.investment.findFirst({ where: { propertyId: p.id, userId: { in: users.map((u) => u.id) } }, orderBy: { amountInvested: "desc" } });
      if (big && Number(big.amountInvested) > over) await prisma.investment.update({ where: { id: big.id }, data: { amountInvested: Number(big.amountInvested) - over } });
    }
  }
  if (!(await prisma.question.count())) {
    const p = properties[0];
    await prisma.question.createMany({ data: [
      { userId: users[0].id, propertyId: p.id, body: "Are the service charges included in the projected yield?", answer: "Yes. The projected yield is shown after service charges and management costs.", answeredAt: daysAgo(3), createdAt: daysAgo(5) },
      { userId: users[1].id, propertyId: p.id, body: "How many tenants are in the building at the moment?", createdAt: daysAgo(1) },
    ] });
  }
  console.log(`Seeded ${properties.length} properties, demo data and accounts.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect().then(() => process.exit()));
