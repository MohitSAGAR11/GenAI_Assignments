import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";

export function notFoundRoute(req, res) {
  res.status(404).json({ error: "Route not found." });
}

// Express recognises an error handler by its 4 parameters, so keep `next` even though it is unused.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must be valid JSON." });
  }
  // Other client mistakes reported by Express itself: body over the size limit, undecodable URL, unsupported charset.
  if (err.status >= 400 && err.status < 500) {
    return res.status(400).json({ error: "The request is malformed or too large." });
  }
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: err.message });
  }
  // Anything else is unexpected (usually MongoDB being unavailable): log details, hide them from the client.
  console.error("Unexpected server error:", err);
  return res.status(500).json({ error: "A database or server error occurred. Please try again." });
}
