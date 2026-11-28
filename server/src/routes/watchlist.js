const router = require("express").Router();
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, id, HttpError } = require("../lib/http");
const { serializeMany } = require("../lib/property");

router.use(verifyAuth);

router.get("/", wrap(async (req, res) => {
  const rows = await prisma.watchlist.findMany({ where: { userId: req.userId }, orderBy: { createdAt: "desc" }, include: { property: true } });
  res.json({ properties: await serializeMany(rows.map((r) => r.property)) });
}));

router.get("/ids", wrap(async (req, res) => {
  const rows = await prisma.watchlist.findMany({ where: { userId: req.userId }, select: { propertyId: true } });
  res.json({ propertyIds: rows.map((r) => r.propertyId) });
}));

router.post("/:propertyId", wrap(async (req, res) => {
  const propertyId = id(req.params.propertyId);
  if (!(await prisma.property.findUnique({ where: { id: propertyId } }))) throw new HttpError(404, "Property not found");
  await prisma.watchlist.upsert({ where: { userId_propertyId: { userId: req.userId, propertyId } }, update: {}, create: { userId: req.userId, propertyId } });
  res.status(201).json({ success: true });
}));

router.delete("/:propertyId", wrap(async (req, res) => {
  await prisma.watchlist.deleteMany({ where: { userId: req.userId, propertyId: id(req.params.propertyId) } });
  res.json({ success: true });
}));

module.exports = router;
