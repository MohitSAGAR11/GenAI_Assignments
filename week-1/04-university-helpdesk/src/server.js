import "dotenv/config";
import express from "express";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { tool } from "@langchain/core/tools";
import { createAgent } from "langchain";
import { z } from "zod";
import { getUniversityInformation } from "./university.js";

const universityTool = tool(
  ({ topic }) => {
    console.log("Tool get_university_information:", topic);
    return JSON.stringify(getUniversityInformation(topic));
  },
  {
    name: "get_university_information",
    description:
      "Get one fictional university policy: attendance, examination, fees, library, assignments, or scholarship.",
    schema: z.object({ topic: z.string().trim().min(1) }),
  },
);
const model = new ChatGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY,
  model: process.env.GEMINI_MODEL,
  temperature: 0,
});

const agent = createAgent({
  model,
  tools: [universityTool],
  systemPrompt:
    "Use the university tool for every university fact. For an unavailable topic say information is unavailable. Never invent policy consequences or scholarship guarantees.",
});

const app = express();
app.use(express.json());

const extract = (c) =>
  typeof c === "string"
    ? c.trim()
    : c
        .map((p) => p.text ?? "")
        .join("")
        .trim();

app.post("/helpdesk/chat", async (req, res) => {
  if (typeof req.body?.prompt !== "string" || !req.body.prompt.trim()) {
    return res.status(400).json({ error: "Invalid prompt" });
  }

  try {
    const result = await agent.invoke({
      messages: [{ role: "user", content: req.body.prompt }],
    });
    const response = extract(result.messages.at(-1).content);
    if (!response) throw new Error("Empty response");
    res.json({ response });
  } catch {
    res.status(502).json({ error: "AI service is unavailable." });
  }
});

app.listen(process.env.PORT || 3004, () =>
  console.log("http://localhost:3004"),
);
