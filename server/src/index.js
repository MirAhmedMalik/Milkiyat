const { PORT, CLIENT_ORIGIN } = require("./lib/env");
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit").default;
const { errorHandler } = require("./lib/http");
const engine = require("./lib/engine");

const app = express();
app.disable("x-powered-by");
app.use(cors(CLIENT_ORIGIN ? { origin: CLIENT_ORIGIN.split(",") } : { origin: /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/ }));
app.use(express.json({ limit: "200kb" }));

const limit = (max, message) =>
  rateLimit({ windowMs: 15 * 60 * 1000, limit: max, standardHeaders: true, legacyHeaders: false, message: { error: message } });

app.get("/api/health", (req, res) => res.json({ status: "ok", service: "milkiyat-server" }));

app.use(["/api/auth/login", "/api/auth/signup"], limit(60, "Too many attempts. Please wait a few minutes."));
app.use("/api/contact", limit(10, "Too many messages. Please try again later."));
app.use("/api/kyc", limit(40, "Too many verification attempts. Please try again later."));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/properties", require("./routes/properties"));
app.use("/api/market", require("./routes/market"));
app.use("/api/kyc", require("./routes/kyc"));
app.use("/api/dashboard", require("./routes/dashboard"));
app.use("/api/watchlist", require("./routes/watchlist"));
app.use("/api/contact", require("./routes/contact"));
app.use("/api/wallet", require("./routes/wallet"));
app.use("/api/goals", require("./routes/goals"));
app.use("/api/plans", require("./routes/plans"));
app.use("/api/alerts", require("./routes/alerts"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/listings", require("./routes/listings"));
app.use("/api/tickets", require("./routes/tickets"));
app.use("/api/certificates", require("./routes/certificates"));
app.use("/api/admin", require("./routes/admin"));

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Milkiyat server running on http://localhost:${PORT}`);
  engine.start();
});
