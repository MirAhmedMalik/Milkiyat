class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function parse(schema, value) {
  const r = schema.safeParse(value ?? {});
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message || "Invalid request");
  return r.data;
}

function id(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 2147483647) throw new HttpError(400, "Invalid id");
  return n;
}

function errorHandler(err, req, res, _next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body" });
  if (err?.name === "MulterError" || /Unsupported file type/.test(err?.message || "")) {
    return res.status(400).json({ error: err.message });
  }
  if (err?.code === "P2025") return res.status(404).json({ error: "Not found" });
  console.error(`${req.method} ${req.originalUrl}`, err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
}

module.exports = { HttpError, wrap, parse, id, errorHandler };
