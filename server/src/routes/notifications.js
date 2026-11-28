const router = require("express").Router();
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, id } = require("../lib/http");

router.use(verifyAuth);

router.get("/", wrap(async (req, res) => {
  res.json(await prisma.notification.findMany({ where: { userId: req.userId }, orderBy: { createdAt: "desc" }, take: 100 }));
}));

router.post("/read-all", wrap(async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: req.userId, read: false }, data: { read: true } });
  res.json({ success: true });
}));

router.post("/:id/read", wrap(async (req, res) => {
  await prisma.notification.updateMany({ where: { id: id(req.params.id), userId: req.userId }, data: { read: true } });
  res.json({ success: true });
}));

router.delete("/:id", wrap(async (req, res) => {
  await prisma.notification.deleteMany({ where: { id: id(req.params.id), userId: req.userId } });
  res.json({ success: true });
}));

module.exports = router;
