import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../src/app.js";
import { createLlmService } from "../src/services/llmService.js";
import { createMapMemory } from "../src/services/memory/mapMemory.js";

// Fake model: records the messages it receives and answers "reply-N".
const fakeModel = {
  calls: [],
  fail: false,
  reply: null,
  async invoke(messages) {
    this.calls.push(messages.map((m) => m.content));
    if (this.fail) throw new Error("provider down");
    return { content: this.reply ?? `reply-${this.calls.length}` };
  },
};

let server;
let baseUrl;
let memory;

before(async () => {
  memory = createMapMemory();
  server = createApp({ llm: createLlmService(fakeModel), memory }).listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(() => {
  fakeModel.calls = [];
  fakeModel.fail = false;
  fakeModel.reply = null;
  ["chat-A", "chat-B"].forEach((id) => memory.clear(id));
});

after(() => {
  server.closeAllConnections();
  server.close();
});

async function chat(conversationId, prompt) {
  const response = await fetch(`${baseUrl}/api/tutor/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ conversationId, prompt }),
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}

const lastModelInput = () => fakeModel.calls.at(-1);

test("follow-up in chat A includes A's earlier turn, in chronological order, prompt once", async () => {
  await chat("chat-A", "My preferred language is JavaScript.");
  const { status, body } = await chat("chat-A", "Which language do I prefer?");
  assert.equal(status, 200);
  assert.equal(body.conversationId, "chat-A");
  const input = lastModelInput();
  assert.equal(input.length, 4); // system, user, assistant, current user
  assert.equal(input[1], "My preferred language is JavaScript.");
  assert.equal(input[2], "reply-1");
  assert.equal(input.filter((c) => c === "Which language do I prefer?").length, 1);
});

test("chat B never receives chat A's history", async () => {
  await chat("chat-A", "My preferred language is JavaScript.");
  await chat("chat-B", "My preferred language is Python.");
  await chat("chat-B", "Which language do I prefer?");
  const input = lastModelInput();
  assert.ok(input.includes("My preferred language is Python."));
  assert.ok(!input.includes("My preferred language is JavaScript."));
});

test("clearing A empties A's history and leaves B untouched", async () => {
  await chat("chat-A", "A1");
  await chat("chat-B", "B1");
  const res = await fetch(`${baseUrl}/api/tutor/conversations/chat-A`, { method: "DELETE" });
  assert.equal(res.status, 204);

  await chat("chat-A", "A2");
  assert.equal(lastModelInput().length, 2); // system + current prompt only
  await chat("chat-B", "B2");
  assert.equal(lastModelInput().length, 4); // B kept its history
});

test("model failure returns 502 and does not change history", async () => {
  await chat("chat-A", "First");
  fakeModel.fail = true;
  assert.equal((await chat("chat-A", "This will fail")).status, 502);
  assert.equal(memory.getHistory("chat-A").length, 2);
  assert.ok(!memory.getHistory("chat-A").some((m) => m.content === "This will fail"));
});

test("missing id, invalid id and empty prompt return 400 without a model call", async () => {
  assert.equal((await chat(undefined, "Hi")).status, 400);
  assert.equal((await chat("has spaces", "Hi")).status, 400);
  assert.equal((await chat("x".repeat(101), "Hi")).status, 400);
  assert.equal((await chat("chat-A", "   ")).status, 400);
  assert.equal(fakeModel.calls.length, 0);
});

test("DELETE with an invalid id returns 400", async () => {
  const res = await fetch(`${baseUrl}/api/tutor/conversations/bad%20id`, { method: "DELETE" });
  assert.equal(res.status, 400);
});


test("empty model answer returns 502 and does not change history", async () => {
  await chat("chat-A", "First");
  fakeModel.reply = "   ";
  assert.equal((await chat("chat-A", "Blank answer")).status, 502);
  assert.equal(memory.getHistory("chat-A").length, 2);
});

test("malformed URL encoding and malformed JSON return 400", async () => {
  const badId = await fetch(`${baseUrl}/api/tutor/conversations/%E0%A4%A`, { method: "DELETE" });
  assert.equal(badId.status, 400);
  const badJson = await fetch(`${baseUrl}/api/tutor/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{ not json",
  });
  assert.equal(badJson.status, 400);
});

test("request body over 20 KB returns 413", async () => {
  assert.equal((await chat("chat-A", "x".repeat(25_000))).status, 413);
  assert.equal(fakeModel.calls.length, 0);
});
