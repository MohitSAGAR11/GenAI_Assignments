import "dotenv/config";
import express from "express";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { tool } from "@langchain/core/tools";
import { createAgent } from "langchain";
import { z } from "zod";
import {
  expenses,
  total,
  categoryTotal,
  breakdown,
  budgetStatus,
} from "./expenses.js";

const log = (name, input) => console.log(`TOOL ${name}:`, input);
const tools = [
  tool(
    () => {
      log("get_total_expenses", {});
      return JSON.stringify({ total: total() });
    },
    {
      name: "get_total_expenses",
      description: "Gets total INR spending.",
      schema: z.object({}),
    },
  ),
  tool(
    ({ category }) => {
      log("get_category_expenses", { category });
      const amount = categoryTotal(category);
      return JSON.stringify(
        amount
          ? { found: true, category, amount }
          : { found: false, message: `No recorded category: ${category}` },
      );
    },
    {
      name: "get_category_expenses",
      description: "Gets INR spending in one category.",
      schema: z.object({ category: z.string().trim().min(1) }),
    },
  ),
  tool(
    () => {
      log("get_expense_breakdown", {});
      return JSON.stringify(breakdown());
    },
    {
      name: "get_expense_breakdown",
      description: "Gets spending grouped by category.",
      schema: z.object({}),
    },
  ),
  tool(
    () => {
      log("get_budget_status", {});
      return JSON.stringify(budgetStatus());
    },
    {
      name: "get_budget_status",
      description: "Gets monthly budget, total spent, and remaining INR.",
      schema: z.object({}),
    },
  ),
];

const model = new ChatGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY,
  model: process.env.GEMINI_MODEL,
  temperature: 0,
});

const agent = createAgent({
  model,
  tools,
  systemPrompt:
    "Use tools for all numeric claims. Do not invent categories. Ground suggestions in actual breakdown data. For a proposed purchase, obtain remaining balance then calculate exactly from returned data.",
});

const app = express();
app.use(express.json());
const extract = (c) =>
  typeof c === "string"
    ? c.trim()
    : c
        .map((p) => p.text ?? "")
        .join(" ")
        .trim();

app.post("/expenses/chat", async (req, res) => {
  if (typeof req.body?.prompt !== "string" || !req.body.prompt.trim())
    return res.status(400).json({ error: "prompt must be a non-empty string" });
  try {
    const r = await agent.invoke({
      messages: [{ role: "user", content: req.body.prompt }],
    });
    const response = extract(r.messages.at(-1).content);
    if (!response) throw new Error("Empty");
    res.json({ response });
  } catch {
    res.status(502).json({ error: "AI service is unavailable." });
  }
});
app.listen(process.env.PORT || 3005, () =>
  console.log("http://localhost:3005"),
);
