import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { badGateway } from "../utils/AppError.js";
import { MAX_AI_TEXT_LENGTH } from "../utils/limits.js";

export function extractText(content) {
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content.map((part) => (typeof part === "string" ? part : part?.text ?? "")).join("").trim();
  }
  return "";
}

export function createLlmService(model) {
  return {
    async generateText({ system, user }) {
      let response;
      try {
        response = await model.invoke([new SystemMessage(system), new HumanMessage(user)]);
      } catch (error) {
        console.error("LLM provider error:", error.message);
        throw badGateway("The AI service is unavailable. Please try again.");
      }
      const text = extractText(response?.content);
      if (!text) throw badGateway("The AI service returned an empty response.");
      if (text.length > MAX_AI_TEXT_LENGTH) throw badGateway("The AI service returned an unusably long response.");
      return text;
    },
  };
}
