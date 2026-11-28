const router = require("express").Router();
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { verifyAuth } = require("../lib/authMiddleware");
const { wrap, parse, id, HttpError } = require("../lib/http");

router.use(verifyAuth);

router.get("/", wrap(async (req, res) => {
  res.json(await prisma.alert.findMany({ where: { userId: req.userId }, orderBy: { createdAt: "desc" }, include: { property: { select: { id: true, title: true, city: true, expectedYield: true } } } }));
}));

router.post("/", wrap(async (req, res) => {
  const data = parse(z.object({
    type: z.enum(["funding_above", "yield_above", "new_in_city"]),
    propertyId: z.number().int().optional(),
    city: z.string().trim().max(60).optional(),
    threshold: z.number().min(0).max(100).optional(),
  }), req.body);
  if (data.type === "new_in_city") {
    if (!data.city) throw new HttpError(400, "Choose a city");
    data.propertyId = undefined;
    data.threshold = undefined;
  } else {
    if (!data.propertyId || !(await prisma.property.findUnique({ where: { id: data.propertyId } }))) throw new HttpError(400, "Choose a property");
    if (!data.threshold) throw new HttpError(400, "Enter a percentage");
    data.city = undefined;
  }
  if ((await prisma.alert.count({ where: { userId: req.userId } })) >= 50) throw new HttpError(400, "You can keep up to 50 alerts");
  res.status(201).json(await prisma.alert.create({ data: { ...data, userId: req.userId } }));
}));

router.patch("/:id", wrap(async (req, res) => {
  const { active } = parse(z.object({ active: z.boolean() }), req.body);
  const r = await prisma.alert.updateMany({ where: { id: id(req.params.id), userId: req.userId }, data: { active } });
  if (!r.count) throw new HttpError(404, "Alert not found");
  res.json({ success: true });
}));

router.delete("/:id", wrap(async (req, res) => {
  await prisma.alert.deleteMany({ where: { id: id(req.params.id), userId: req.userId } });
  res.json({ success: true });
}));

module.exports = router;
