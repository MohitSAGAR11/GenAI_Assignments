// src/server.js
import "dotenv/config";
import express from "express";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { TavilySearch } from "@langchain/tavily";
import { tool } from "@langchain/core/tools";
import { createAgent } from "langchain";
import { z } from "zod";
import { searchProduct, filterProducts, checkStock } from "./catalogue.js";
const logged = (name, fn) => (input) => {
  console.log(`TOOL ${name}:`, input);
  return JSON.stringify(fn(input));
};
const internal = [
  tool(
    logged(
      "search_product",
      ({ productName }) => searchProduct(productName) ?? { found: false },
    ),
    {
      name: "search_product",
      description: "Find exact internal store product details.",
      schema: z.object({ productName: z.string().trim().min(1) }),
    },
  ),
  tool(logged("filter_products", filterProducts), {
    name: "filter_products",
    description:
      "Filter internal products by category, inclusive maximum INR price, and optional minimum RAM.",
    schema: z.object({
      category: z.string().trim().min(1),
      maxPrice: z.number().nonnegative().optional(),
      minRamGB: z.number().positive().optional(),
    }),
  }),
  tool(
    logged("check_stock", ({ productName }) => checkStock(productName)),
    {
      name: "check_stock",
      description: "Check internal store availability.",
      schema: z.object({ productName: z.string().trim().min(1) }),
    },
  ),
];
const model = new ChatGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY,
  model: process.env.GEMINI_MODEL,
  temperature: 0,
});
const tavily = process.env.TAVILY_API_KEY
  ? new TavilySearch({
      apiKey: process.env.TAVILY_API_KEY,
      maxResults: 5,
    })
  : null;
const agent = createAgent({
  model,
  tools: tavily ? [...internal, tavily] : internal,
  systemPrompt:
    "Use internal tools for store facts and Tavily only for current market research or explicit external comparison. State store versus external prices separately, include retrieved source links, and do not claim exact like-for-like matches where configurations are uncertain. Never recommend zero-stock products as immediately purchasable.",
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
app.post("/shopping/chat", async (req, res) => {
  if (typeof req.body?.prompt !== "string" || !req.body.prompt.trim())
    return res
      .status(400)
      .json({ error: "prompt must be a non-empty string." });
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
app.listen(process.env.PORT || 3006, () =>
  console.log("http://localhost:3006"),
);
