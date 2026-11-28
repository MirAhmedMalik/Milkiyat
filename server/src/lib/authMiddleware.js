const jwt = require("jsonwebtoken");
const prisma = require("./prisma");
const { JWT_SECRET } = require("./env");

function verifyAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) return res.status(401).json({ error: "Please log in to continue" });
  try {
    req.userId = jwt.verify(token, JWT_SECRET).userId;
    next();
  } catch {
    res.status(401).json({ error: "Your session has expired. Please log in again." });
  }
}

function verifyAdmin(req, res, next) {
  verifyAuth(req, res, async () => {
    try {
      const user = await prisma.user.findUnique({ where: { id: req.userId }, select: { role: true } });
      if (user?.role !== "admin") return res.status(403).json({ error: "Admins only" });
      next();
    } catch (err) {
      next(err);
    }
  });
}

const signToken = (userId) => jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });

module.exports = { verifyAuth, verifyAdmin, signToken };
