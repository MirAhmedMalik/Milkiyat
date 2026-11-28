const prisma = require("./prisma");

// Notifications are a side effect: a failure here must never undo the action.
async function notify(userId, { type, title, body, link = null }) {
  try {
    await prisma.notification.create({ data: { userId, type, title, body, link } });
  } catch (err) {
    console.error("notify failed:", err.message);
  }
}

module.exports = { notify };
