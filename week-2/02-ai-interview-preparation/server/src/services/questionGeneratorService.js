import { INTERVIEWER_SYSTEM_PROMPT, buildInterviewerUserPrompt } from "../prompts/interviewerPrompt.js";

export function generateQuestions(llm, profile, questionCount) {
  return llm.generateText({
    system: INTERVIEWER_SYSTEM_PROMPT,
    user: buildInterviewerUserPrompt(profile, questionCount),
  });
}
