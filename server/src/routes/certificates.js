const router = require("express").Router();
const crypto = require("crypto");
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, HttpError } = require("../lib/http");
const { holdings } = require("../lib/portfolio");
const { JWT_SECRET } = require("../lib/env");

const sign = (userId, propertyId) =>
  crypto.createHmac("sha256", JWT_SECRET).update(`certificate:${userId}:${propertyId}`).digest("hex").slice(0, 10).toUpperCase();
const codeFor = (userId, propertyId) => `MLK-${propertyId}-${userId}-${sign(userId, propertyId)}`;

router.get("/", verifyAuth, wrap(async (req, res) => {
  const [list, user] = await Promise.all([holdings(req.userId), prisma.user.findUnique({ where: { id: req.userId }, select: { name: true } })]);
  res.json(list.map((h) => ({ ...h, holder: user.name, code: codeFor(req.userId, h.propertyId) })));
}));

// Public check of a certificate code. Shows only a shortened holder name.
router.get("/verify/:code", wrap(async (req, res) => {
  const m = /^MLK-(\d{1,9})-(\d{1,9})-([0-9A-F]{10})$/.exec(String(req.params.code).toUpperCase());
  if (!m) throw new HttpError(404, "That is not a valid certificate code");
  const [, propertyId, userId, mac] = m;
  if (!crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(sign(Number(userId), Number(propertyId))))) throw new HttpError(404, "That is not a valid certificate code");
  const user = await prisma.user.findUnique({ where: { id: Number(userId) }, select: { name: true } });
  const h = user && (await holdings(Number(userId))).find((x) => x.propertyId === Number(propertyId));
  if (!h) throw new HttpError(404, "This certificate is no longer active");
  const [first, ...rest] = user.name.split(" ");
  res.json({ code: req.params.code.toUpperCase(), holder: rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first, title: h.title, city: h.city, units: h.units, percentOwnership: h.percentOwnership, since: h.since });
}));

module.exports = router;
