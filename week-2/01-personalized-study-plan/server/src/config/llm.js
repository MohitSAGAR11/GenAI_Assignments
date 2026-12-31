import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

export function createChatModel() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. Copy .env.example to .env and set it.");
  }
  return new ChatGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    temperature: 0.3,
    maxRetries: 1,
  });
}
