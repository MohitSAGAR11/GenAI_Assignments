import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { badGateway } from "../utils/AppError.js";

const MESSAGE_CLASSES = { system: SystemMessage, user: HumanMessage, assistant: AIMessage };

export function toLangChainMessages(messages) {
  return messages.map(({ role, content }) => {
    const MessageClass = MESSAGE_CLASSES[role];
    if (!MessageClass) throw new Error(`Unknown message role: ${role}`);
    return new MessageClass(content);
  });
}

export function extractText(content) {
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content.map((part) => (typeof part === "string" ? part : part?.text ?? "")).join("").trim();
  }
  return "";
}

export function createLlmService(model) {
  return {
    async chat(messages) {
      let response;
      try {
        response = await model.invoke(toLangChainMessages(messages));
      } catch (error) {
        console.error("LLM provider error:", error.message);
        throw badGateway("The AI tutor is unavailable. Please try again.");
      }
      const text = extractText(response?.content);
      if (!text) throw badGateway("The AI tutor returned an empty response.");
      return text;
    },
  };
}
