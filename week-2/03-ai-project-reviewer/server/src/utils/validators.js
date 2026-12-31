import { badRequest } from "./AppError.js";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export const isObjectId = (value) => typeof value === "string" && OBJECT_ID_PATTERN.test(value);

export function requireObjectId(value, field) {
  if (!isObjectId(value)) throw badRequest(`${field} must be a valid MongoDB ObjectId.`);
  return value;
}

export function requireText(value, field, maxLength) {
  if (typeof value !== "string" || !value.trim()) throw badRequest(`${field} is required and cannot be blank.`);
  const text = value.trim();
  if (text.length > maxLength) throw badRequest(`${field} must be at most ${maxLength} characters.`);
  return text;
}

// Empty / missing is allowed (e.g. a submission without code), but if present it must be a string within limits.
export function optionalText(value, field, maxLength) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw badRequest(`${field} must be a string.`);
  if (value.length > maxLength) throw badRequest(`${field} must be at most ${maxLength} characters.`);
  return value.trim();
}
