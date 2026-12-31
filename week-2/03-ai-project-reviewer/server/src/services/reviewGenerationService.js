import { MAX_FEEDBACK_LENGTH } from "../models/Review.js";
import { REVIEWER_SYSTEM_PROMPT, buildReviewerUserPrompt } from "../prompts/reviewerPrompt.js";
import { badGateway } from "../utils/AppError.js";

// Generates draft text only; saving and state transitions belong to the controller.
export async function generateDraftFeedback(llm, { rubric, submission }) {
  const draft = await llm.generateText({
    system: REVIEWER_SYSTEM_PROMPT,
    user: buildReviewerUserPrompt({ rubric, submission }),
  });
  if (draft.length > MAX_FEEDBACK_LENGTH) throw badGateway("The AI service returned feedback that is too long to save.");
  return draft;
}
