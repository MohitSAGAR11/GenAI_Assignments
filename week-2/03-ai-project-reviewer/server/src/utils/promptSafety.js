export const PROMPT_TAGS = ["rubric", "assignment_instructions", "submission", "summary", "code_excerpt"];

const TAG_PATTERN = new RegExp(`<\\s*/?\\s*(${PROMPT_TAGS.join("|")})\\b[^>]*>`, "gi");

// Prevents student text from opening/closing our delimiter tags.
export function neutralizeTags(text) {
  return String(text).replace(TAG_PATTERN, (match) => match.replace(/</g, "‹").replace(/>/g, "›"));
}
