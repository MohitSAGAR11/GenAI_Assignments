import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { Conversation } from "../src/models/Conversation.js";
import { Message } from "../src/models/Message.js";
import { createLlmService } from "../src/services/llmService.js";

const TEST_DB_URI = process.env.MONGODB_URI_TEST || "mongodb://127.0.0.1:27017/tutor_memory_test";

const fakeModel = {
  inputs: [],
  fail: false,
  async invoke(messages) {
    this.inputs.push(messages.map((m) => m.content));
    if (this.fail) throw new Error("provider down");
    return { content: `reply-${this.inputs.length}` };
  },
};

let server;
let baseUrl;

async function startServer() {
  server = createApp({ llm: createLlmService(fakeModel) }).listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
}

function stopServer() {
  server.closeAllConnections();
  server.close();
}

before(async () => {
  await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 5000 });
  await Message.syncIndexes();
  await startServer();
});

beforeEach(async () => {
  await Promise.all([Conversation.deleteMany({}), Message.deleteMany({})]);
  fakeModel.inputs = [];
  fakeModel.fail = false;
});

after(async () => {
  stopServer();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

async function chat(conversationId, prompt) {
  const res = await fetch(`${baseUrl}/api/tutor/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ conversationId, prompt }),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

async function get(path) {
  const res = await fetch(baseUrl + path);
  return { status: res.status, body: await res.json().catch(() => null) };
}

test("fresh id: one conversation and two messages", async () => {
  const { status } = await chat("chat-A", "My preferred language is JavaScript.");
  assert.equal(status, 200);
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(await Message.countDocuments({ conversationId: "chat-A" }), 2);
});

test("second turn: same metadata and title, four messages, history sent to the model", async () => {
  await chat("chat-A", "My preferred language is JavaScript.");
  const before = await Conversation.findById("chat-A").lean();
  await new Promise((resolve) => setTimeout(resolve, 10));
  await chat("chat-A", "Which language do I prefer?");

  const afterDoc = await Conversation.findById("chat-A").lean();
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(afterDoc.title, "My preferred language is JavaScript.");
  assert.ok(afterDoc.updatedAt > before.updatedAt);
  assert.equal(await Message.countDocuments({ conversationId: "chat-A" }), 4);
  assert.deepEqual(fakeModel.inputs.at(-1).slice(1), ["My preferred language is JavaScript.", "reply-1", "Which language do I prefer?"]);
});

test("restart: a new app instance reads stored history from MongoDB", async () => {
  await chat("chat-A", "My preferred language is JavaScript.");
  stopServer();
  await startServer(); // simulated restart: no in-memory state survives, only MongoDB
  await chat("chat-A", "Which language do I prefer?");
  assert.ok(fakeModel.inputs.at(-1).includes("My preferred language is JavaScript."));
});

test("different id gets no messages from the first conversation", async () => {
  await chat("chat-A", "My preferred language is JavaScript.");
  await chat("chat-B", "Which language do I prefer?");
  assert.equal(fakeModel.inputs.at(-1).length, 2); // system + current prompt only
});

test("list conversations: titles and latest activity first", async () => {
  await chat("chat-A", "First A");
  await new Promise((resolve) => setTimeout(resolve, 10));
  await chat("chat-B", "First B");
  await new Promise((resolve) => setTimeout(resolve, 10));
  await chat("chat-A", "Second A");

  const { status, body } = await get("/api/conversations");
  assert.equal(status, 200);
  assert.deepEqual(body.map((c) => c.id), ["chat-A", "chat-B"]);
  assert.equal(body[0].title, "First A");
  assert.deepEqual(Object.keys(body[0]).sort(), ["id", "title", "updatedAt"]);
});

test("read messages: ordered role/content; unknown 404; invalid 400", async () => {
  await chat("chat-A", "Q1");
  await chat("chat-A", "Q2");
  const { status, body } = await get("/api/conversations/chat-A/messages");
  assert.equal(status, 200);
  assert.deepEqual(body.messages, [
    { role: "user", content: "Q1" },
    { role: "assistant", content: "reply-1" },
    { role: "user", content: "Q2" },
    { role: "assistant", content: "reply-2" },
  ]);
  assert.equal((await get("/api/conversations/missing-id/messages")).status, 404);
  assert.equal((await get("/api/conversations/bad%20id/messages")).status, 400);
});

test("provider failure: 502 and nothing written", async () => {
  fakeModel.fail = true;
  assert.equal((await chat("chat-A", "Hello")).status, 502);
  assert.equal(await Conversation.countDocuments(), 0);
  assert.equal(await Message.countDocuments(), 0);
});

test("title is truncated to 100 characters; invalid input is 400", async () => {
  await chat("chat-long", "x".repeat(150));
  assert.equal((await Conversation.findById("chat-long").lean()).title.length, 100);
  assert.equal((await chat("chat-A", "   ")).status, 400);
  assert.equal((await chat("not valid!", "hi")).status, 400);
});

test("messages with equal timestamps are ordered by _id, not insertion order", async () => {
  const createdAt = new Date("2026-01-01T00:00:00.000Z");
  const [firstId, secondId] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  await Conversation.create({ _id: "chat-tie", title: "Tie" });
  await Message.collection.insertMany([
    { _id: secondId, conversationId: "chat-tie", role: "assistant", content: "second", createdAt, updatedAt: createdAt },
    { _id: firstId, conversationId: "chat-tie", role: "user", content: "first", createdAt, updatedAt: createdAt },
  ]);
  const { body } = await get("/api/conversations/chat-tie/messages");
  assert.deepEqual(body.messages.map((m) => m.content), ["first", "second"]);
});

test("malformed requests are client errors, not database errors", async () => {
  const post = (body) =>
    fetch(`${baseUrl}/api/tutor/chat`, { method: "POST", headers: { "content-type": "application/json" }, body });

  assert.equal((await post("{not json")).status, 400);
  assert.equal((await post(JSON.stringify({ conversationId: "chat-A", prompt: "x".repeat(4001) }))).status, 400);
  assert.equal((await post(JSON.stringify({ conversationId: "chat-A", prompt: "x".repeat(30000) }))).status, 413);
  assert.equal((await get("/api/conversations/%E0/messages")).status, 400);
  assert.equal(fakeModel.inputs.length, 0);
});

test("write failure after a model answer: 500, no response text returned", async (t) => {
  t.mock.method(Message, "insertMany", async () => {
    throw new Error("write failed");
  });
  const { status, body } = await chat("chat-A", "Hello");
  assert.equal(status, 500);
  assert.deepEqual(Object.keys(body), ["error"]);
  assert.equal(await Message.countDocuments(), 0);
});

test("database unavailable: controlled 500 on every route and no model call", async () => {
  await mongoose.disconnect();
  mongoose.set("bufferCommands", false); // fail at once instead of waiting for a reconnect
  try {
    const results = [await chat("chat-A", "Hello"), await get("/api/conversations"), await get("/api/conversations/chat-A/messages")];
    for (const { status, body } of results) {
      assert.equal(status, 500);
      assert.deepEqual(body, { error: "A database error occurred. Please try again." });
    }
    assert.equal(fakeModel.inputs.length, 0);
  } finally {
    mongoose.set("bufferCommands", true);
    await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 5000 });
  }
});
