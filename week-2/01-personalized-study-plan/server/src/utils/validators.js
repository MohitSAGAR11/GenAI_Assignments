import { badRequest } from "./AppError.js";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Strict check: exactly 24 hex characters (mongoose.isValidObjectId also accepts any 12-char string).
export const isObjectId = (value) => typeof value === "string" && OBJECT_ID_PATTERN.test(value);

export const isUuid = (value) => typeof value === "string" && UUID_PATTERN.test(value);

// Returns the trimmed text or throws HTTP 400.
export function requireText(value, field, maxLength) {
  if (typeof value !== "string" || !value.trim()) {
    throw badRequest(`${field} is required and cannot be blank.`);
  }
  const text = value.trim();
  if (text.length > maxLength) {
    throw badRequest(`${field} must be at most ${maxLength} characters.`);
  }
  return text;
}
