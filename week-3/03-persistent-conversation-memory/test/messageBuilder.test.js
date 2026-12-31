import { test } from "node:test";
import assert from "node:assert/strict";
import { buildModelMessages } from "../src/services/messageBuilder.js";

test("system first, history in order, prompt exactly once at the end", () => {
  const messages = buildModelMessages({
    systemPrompt: "SYS",
    history: [{ role: "user", content: "u1" }, { role: "assistant", content: "a1" }],
    prompt: "u2",
  });
  assert.deepEqual(messages.map((m) => `${m.role}:${m.content}`), ["system:SYS", "user:u1", "assistant:a1", "user:u2"]);
});
