require("dotenv").config({ quiet: true, path: require("path").join(__dirname, "..", "..", ".env") });

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Add it to server/.env and start again.");
  process.exit(1);
}

// Keys are sometimes pasted as <key>; the brackets are never part of the key.
const key = (name) => (process.env[name] || "").trim().replace(/^<|>$/g, "");

module.exports = {
  PORT: process.env.PORT || 4000,
  JWT_SECRET: process.env.JWT_SECRET,
  SERPAPI_KEY: key("SERPAPI_KEY"),
  NUTRIENT_KEY: key("NUTRIENT_DWS_API_KEY") || key("NUTRIENT_DATA_EXTRACTION_KEY"),
  RESEND_KEY: key("RESEND_API_KEY"),
  CONTACT_TO: process.env.CONTACT_RECEIVER_EMAIL || "",
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || "",
  UNVERIFIED_LIMIT: 500,
};
