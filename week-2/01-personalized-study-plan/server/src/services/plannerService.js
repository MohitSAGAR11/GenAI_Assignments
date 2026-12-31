import { PLANNER_SYSTEM_PROMPT, buildPlannerUserPrompt } from "../prompts/plannerPrompt.js";

// Generates plan text only. It never touches the database.
export function generateStudyPlan(llm, goal, window) {
  return llm.generateText({
    system: PLANNER_SYSTEM_PROMPT,
    user: buildPlannerUserPrompt({ goal, window }),
  });
}
