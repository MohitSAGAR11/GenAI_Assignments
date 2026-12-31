import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../src/app.js";
import { TUTOR_SYSTEM_PROMPT } from "../src/prompts/tutorPrompt.js";
import { createLlmService } from "../src/services/llmService.js";
import { createMemoryStore } from "../src/services/memory/index.js";

const JS = "My preferred language is JavaScript.";
const PY = "My preferred language is Python.";
const QUESTION = "Which language do I prefer?";

// Sends the same three turns through the HTTP API and returns the last model input as [type, content] pairs.
async function lastInputFor(mode) {
  const calls = [];
  const model = {
    async invoke(messages) {
      calls.push(messages.map((m) => [m.type, m.content]));
      return { content: `reply-${calls.length}` };
    },
  };
  const server = createApp({ llm: createLlmService(model), memory: createMemoryStore(mode) }).listen(0);
  await once(server, "listening");
  try {
    for (const [conversationId, prompt] of [["chat-A", JS], ["chat-B", PY], ["chat-A", QUESTION]]) {
      const response = await fetch(`http://127.0.0.1:${server.address().port}/api/tutor/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ conversationId, prompt }),
      });
      assert.equal(response.status, 200);
    }
  } finally {
    server.closeAllConnections();
    server.close();
  }
  return calls.at(-1);
}

const system = ["system", TUTOR_SYSTEM_PROMPT];

test("stage 1 stateless: model sees only system + current prompt", async () => {
  assert.deepEqual(await lastInputFor("stateless"), [system, ["human", QUESTION]]);
});

test("stage 2 array: chat B's message leaks into chat A's model input", async () => {
  assert.deepEqual(await lastInputFor("array"), [
    system, ["human", JS], ["ai", "reply-1"], ["human", PY], ["ai", "reply-2"], ["human", QUESTION],
  ]);
});

test("stage 3 map: chat A's model input holds only chat A's turns", async () => {
  assert.deepEqual(await lastInputFor("map"), [
    system, ["human", JS], ["ai", "reply-1"], ["human", QUESTION],
  ]);
});
