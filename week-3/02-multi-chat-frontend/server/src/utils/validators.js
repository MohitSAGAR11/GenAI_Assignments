import { badRequest } from "./AppError.js";

// A crypto.randomUUID() value (36 chars of hex + hyphens) matches this course-wide rule.
export const CONVERSATION_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
export const MAX_PROMPT_LENGTH = 4000;

export function requireConversationId(value) {
  if (typeof value !== "string" || !CONVERSATION_ID_PATTERN.test(value)) {
    throw badRequest("conversationId must be 1-100 letters, digits, hyphens or underscores.");
  }
  return value;
}

export function requirePrompt(value) {
  if (typeof value !== "string" || !value.trim()) throw badRequest("prompt is required and cannot be blank.");
  const prompt = value.trim();
  if (prompt.length > MAX_PROMPT_LENGTH) throw badRequest(`prompt must be at most ${MAX_PROMPT_LENGTH} characters.`);
  return prompt;
}
