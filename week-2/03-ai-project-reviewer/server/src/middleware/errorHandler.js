import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";

export function notFoundRoute(req, res) {
  res.status(404).json({ error: "Route not found." });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must be valid JSON." });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Request body is too large." });
  // Other request errors raised by Express itself, e.g. a malformed URL escape or unsupported charset.
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: "The request could not be read." });
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: err.message });
  }
  console.error("Unexpected server error:", err);
  return res.status(500).json({ error: "A database or server error occurred. Please try again." });
}
