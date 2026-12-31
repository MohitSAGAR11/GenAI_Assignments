import { AppError } from "../utils/AppError.js";

export function notFoundRoute(req, res) {
  res.status(404).json({ error: "Route not found." });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must be valid JSON." });
  // Other client errors raised by Express itself, e.g. body too large (413) or a badly encoded URL (400).
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: err.message });
  // Everything else here is a database/server failure (MongoDB down, write error, timeout).
  console.error("Database/server error:", err.message);
  return res.status(500).json({ error: "A database error occurred. Please try again." });
}
