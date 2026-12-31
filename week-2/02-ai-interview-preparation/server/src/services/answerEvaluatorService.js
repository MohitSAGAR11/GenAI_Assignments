import { EVALUATOR_SYSTEM_PROMPT, buildEvaluatorUserPrompt } from "../prompts/evaluatorPrompt.js";

export function evaluateAnswer(llm, { profile, question, answer, rubricType }) {
  return llm.generateText({
    system: EVALUATOR_SYSTEM_PROMPT,
    user: buildEvaluatorUserPrompt({ profile, question, answer, rubricType }),
  });
}
