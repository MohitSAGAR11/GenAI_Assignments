import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app.js";
import { createLlmService } from "../src/services/llmService.js";
import { createMemoryService } from "../src/services/memoryService.js";

const fakeModel = {
  inputs: [],
  fail: false,
  async invoke(messages) {
    this.inputs.push(messages.map((m) => m.content));
    if (this.fail) throw new Error("down");
    return { content: `reply-${this.inputs.length}` };
  },
};

let server;
let baseUrl;
before(async () => {
  server = createApp({ llm: createLlmService(fakeModel), memory: createMemoryService() }).listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.closeAllConnections();
  server.close();
});

const send = async (conversationId, prompt) => {
  const res = await fetch(`${baseUrl}/api/tutor/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ conversationId, prompt }),
  });
  return { status: res.status, body: await res.json() };
};

test("UUID chats are isolated and replies echo the same id", async () => {
  const a = randomUUID();
  const b = randomUUID();
  await send(a, "Topic A");
  const reply = await send(b, "What did I say about topic A?");
  assert.equal(reply.body.conversationId, b);
  assert.ok(!fakeModel.inputs.at(-1).includes("Topic A"));
});

test("502 when the provider fails, 400 for empty prompt", async () => {
  fakeModel.fail = true;
  assert.equal((await send(randomUUID(), "hi")).status, 502);
  fakeModel.fail = false;
  assert.equal((await send(randomUUID(), "  ")).status, 400);
});

test("follow-ups in one chat include its earlier turns; a failed turn is not stored", async () => {
  const id = randomUUID();
  const first = await send(id, "first question");
  fakeModel.fail = true;
  assert.equal((await send(id, "lost question")).status, 502);
  fakeModel.fail = false;
  await send(id, "second question");
  assert.deepEqual(fakeModel.inputs.at(-1).slice(1), ["first question", first.body.response, "second question"]);
});

test("DELETE clears only the selected conversation", async () => {
  const a = randomUUID();
  const b = randomUUID();
  await send(a, "about A");
  await send(b, "about B");
  const res = await fetch(`${baseUrl}/api/tutor/conversations/${a}`, { method: "DELETE" });
  assert.equal(res.status, 204);
  await send(a, "again A");
  assert.deepEqual(fakeModel.inputs.at(-1).slice(1), ["again A"]);
  await send(b, "again B");
  assert.ok(fakeModel.inputs.at(-1).includes("about B"));
});

test("client mistakes get a JSON 4xx, never a 500", async () => {
  assert.equal((await send("bad id!", "hi")).status, 400);
  assert.equal((await send(randomUUID(), "x".repeat(4001))).status, 400);
  assert.equal((await send(randomUUID(), "x".repeat(25_000))).status, 413);

  const malformed = await fetch(`${baseUrl}/api/tutor/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{oops",
  });
  assert.equal(malformed.status, 400);
  const badEscape = await fetch(`${baseUrl}/api/tutor/conversations/%zz`, { method: "DELETE" });
  assert.equal(badEscape.status, 400);
  assert.ok((await badEscape.json()).error);
});
