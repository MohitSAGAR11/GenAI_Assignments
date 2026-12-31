import { badRequest } from "./AppError.js";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export const isObjectId = (value) => typeof value === "string" && OBJECT_ID_PATTERN.test(value);

export function requireObjectId(value, field) {
  if (!isObjectId(value)) throw badRequest(`${field} must be a valid MongoDB ObjectId.`);
  return value;
}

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

export function requireIntegerInRange(value, field, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw badRequest(`${field} must be a whole number from ${min} to ${max}.`);
  }
  return value;
}
