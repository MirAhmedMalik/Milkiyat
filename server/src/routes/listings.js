const router = require("express").Router();
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, parse, id, HttpError } = require("../lib/http");
const { holdings } = require("../lib/portfolio");
const { move } = require("../lib/wallet");
const { notify } = require("../lib/notify");
const { checkLimit, money } = require("../lib/invest");

const out = (l) => ({
  id: l.id, units: Number(l.units), askPrice: Number(l.askPrice), status: l.status, createdAt: l.createdAt, closedAt: l.closedAt, sellerId: l.sellerId,
  premium: (Number(l.askPrice) / Number(l.units) - 1) * 100,
  property: {
    id: l.property.id, title: l.property.title, city: l.property.city, category: l.property.category, imageUrl: l.property.imageUrl,
    expectedYield: Number(l.property.expectedYield), priceTotal: Number(l.property.priceTotal),
  },
  effectiveYield: (Number(l.units) * Number(l.property.expectedYield)) / Number(l.askPrice),
});

router.get("/", wrap(async (req, res) => {
  const list = await prisma.listing.findMany({ where: { status: "open" }, orderBy: { createdAt: "desc" }, include: { property: true } });
  res.json(list.map(out));
}));

router.get("/mine", verifyAuth, wrap(async (req, res) => {
  const list = await prisma.listing.findMany({ where: { OR: [{ sellerId: req.userId }, { buyerId: req.userId }] }, orderBy: { createdAt: "desc" }, include: { property: true } });
  res.json(list.map((l) => ({ ...out(l), side: l.sellerId === req.userId ? "sell" : "buy" })));
}));

router.post("/", verifyAuth, wrap(async (req, res) => {
  const data = parse(z.object({
    propertyId: z.number().int(),
    units: z.number({ error: "Enter how many shares to sell" }).min(1, "Sell at least $1 of shares"),
    askPrice: z.number({ error: "Enter your price" }).min(1, "The price must be at least $1"),
  }), req.body);
  const units = Math.round(data.units * 100) / 100;
  const askPrice = Math.round(data.askPrice * 100) / 100;
  const ratio = askPrice / units;
  if (ratio < 0.5 || ratio > 2) throw new HttpError(400, "Price your shares between half and double their face value");
  const listing = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${req.userId} FOR UPDATE`;
    const h = (await holdings(req.userId, tx)).find((x) => x.propertyId === data.propertyId);
    if (!h || h.sellable < units) throw new HttpError(400, `You can sell up to ${money(h ? h.sellable : 0)} of this property`);
    return tx.listing.create({ data: { sellerId: req.userId, propertyId: data.propertyId, units, askPrice }, include: { property: true } });
  });
  res.status(201).json(out(listing));
}));

router.post("/:id/cancel", verifyAuth, wrap(async (req, res) => {
  const r = await prisma.listing.updateMany({ where: { id: id(req.params.id), sellerId: req.userId, status: "open" }, data: { status: "cancelled", closedAt: new Date() } });
  if (!r.count) throw new HttpError(404, "That listing is no longer open");
  res.json({ success: true });
}));

router.post("/:id/buy", verifyAuth, wrap(async (req, res) => {
  const listingId = id(req.params.id);
  const l = await prisma.$transaction(async (tx) => {
    // Closing it first makes a second buyer lose the race cleanly.
    const claim = await tx.listing.updateMany({
      where: { id: listingId, status: "open", sellerId: { not: req.userId } },
      data: { status: "sold", buyerId: req.userId, closedAt: new Date() },
    });
    if (!claim.count) throw new HttpError(409, "This listing is yours or is no longer available");
    const listing = await tx.listing.findUnique({ where: { id: listingId }, include: { property: true } });
    const { propertyId, sellerId, units, property } = listing;
    const price = Number(listing.askPrice);
    // Lock both users in a fixed order so two opposite trades cannot deadlock.
    for (const uid of [req.userId, sellerId].sort((a, b) => a - b)) await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${uid} FOR UPDATE`;
    await move(tx, { userId: req.userId, type: "purchase", amount: -price, description: `Bought resale shares of ${property.title}`, propertyId });
    await checkLimit(tx, req.userId, Number(units));
    await move(tx, { userId: sellerId, type: "sale", amount: price, description: `Sold shares of ${property.title}`, propertyId });
    await tx.investment.create({ data: { userId: sellerId, propertyId, amountInvested: -Number(units), kind: "resale_sell" } });
    await tx.investment.create({ data: { userId: req.userId, propertyId, amountInvested: units, kind: "resale_buy" } });
    return listing;
  }, { timeout: 15000 });
  await notify(l.sellerId, { type: "sale", title: "Your shares sold", body: `${money(l.askPrice)} for ${l.property.title} is in your wallet.`, link: "/dashboard/listings" });
  await notify(req.userId, { type: "invest", title: "Shares purchased", body: `You now own ${money(l.units)} more of ${l.property.title}.`, link: "/dashboard/portfolio" });
  res.json({ success: true });
}));

module.exports = router;
