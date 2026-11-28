const router = require("express").Router();
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, parse, id, HttpError } = require("../lib/http");

router.use(verifyAuth);
const text = z.string({ error: "Write a message" }).trim().min(2, "Write a message").max(2000, "Keep it under 2000 characters");
const include = { messages: { orderBy: { createdAt: "asc" } } };

router.get("/", wrap(async (req, res) => {
  res.json(await prisma.ticket.findMany({ where: { userId: req.userId }, orderBy: { updatedAt: "desc" }, include }));
}));

router.post("/", wrap(async (req, res) => {
  const d = parse(z.object({ subject: z.string({ error: "Add a subject" }).trim().min(3, "Add a subject").max(100), category: z.string().trim().max(40).default("General"), body: text }), req.body);
  res.status(201).json(await prisma.ticket.create({ data: { userId: req.userId, subject: d.subject, category: d.category, messages: { create: { body: d.body } } }, include }));
}));

router.post("/:id/reply", wrap(async (req, res) => {
  const { body } = parse(z.object({ body: text }), req.body);
  const t = await prisma.ticket.findFirst({ where: { id: id(req.params.id), userId: req.userId } });
  if (!t) throw new HttpError(404, "Conversation not found");
  res.json(await prisma.ticket.update({ where: { id: t.id }, data: { status: "open", messages: { create: { body } } }, include }));
}));

router.post("/:id/close", wrap(async (req, res) => {
  const r = await prisma.ticket.updateMany({ where: { id: id(req.params.id), userId: req.userId }, data: { status: "closed" } });
  if (!r.count) throw new HttpError(404, "Conversation not found");
  res.json({ success: true });
}));

module.exports = router;
