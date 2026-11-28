const router = require("express").Router();
const fetch = require("node-fetch");
const { z } = require("zod");
const { wrap, parse, HttpError } = require("../lib/http");
const { RESEND_KEY, CONTACT_TO } = require("../lib/env");

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Sends the message with Resend. On its free tier without a verified domain,
// mail can only go to the address the Resend account was opened with.
router.post("/", wrap(async (req, res) => {
  const d = parse(z.object({
    name: z.string({ error: "Enter your name" }).trim().min(2, "Enter your name").max(80),
    email: z.email("Enter a valid email address"),
    message: z.string({ error: "Write a message" }).trim().min(10, "Write a slightly longer message").max(3000),
  }), req.body);
  if (!RESEND_KEY || !CONTACT_TO) throw new HttpError(503, "Email is not set up on this server yet. Please try again later.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Milkiyat Contact Form <onboarding@resend.dev>",
      to: CONTACT_TO,
      reply_to: d.email,
      subject: `New message from ${d.name.replace(/[\r\n]/g, " ")} - Milkiyat`,
      html: `<p><strong>From:</strong> ${esc(d.name)} (${esc(d.email)})</p><p>${esc(d.message).replace(/\n/g, "<br/>")}</p>`,
    }),
  });
  if (!response.ok) {
    console.error("contact: Resend responded with", response.status);
    throw new HttpError(502, "Could not send your message. Please try again shortly.");
  }
  res.json({ success: true });
}));

module.exports = router;
