import { test } from "node:test";
import assert from "node:assert/strict";
import { createArrayMemory } from "../src/services/memory/arrayMemory.js";
import { createMemoryStore } from "../src/services/memory/index.js";
import { createMapMemory } from "../src/services/memory/mapMemory.js";
import { createStatelessMemory } from "../src/services/memory/statelessMemory.js";

test("map: unseen id has empty history and is not created", () => {
  const memory = createMapMemory();
  assert.deepEqual(memory.getHistory("new-id"), []);
  assert.equal(memory.has("new-id"), false);
});

test("map: stores user then assistant in order", () => {
  const memory = createMapMemory();
  memory.saveTurn("a", "Hi", "Hello!");
  memory.saveTurn("a", "Again", "Sure.");
  assert.deepEqual(memory.getHistory("a").map((m) => `${m.role}:${m.content}`), [
    "user:Hi", "assistant:Hello!", "user:Again", "assistant:Sure.",
  ]);
});

test("map: conversations are isolated and clearing one keeps the other", () => {
  const memory = createMapMemory();
  memory.saveTurn("chat-A", "I like JavaScript", "Noted");
  memory.saveTurn("chat-B", "I like Python", "Noted");
  memory.clear("chat-A");
  assert.deepEqual(memory.getHistory("chat-A"), []);
  assert.equal(memory.getHistory("chat-B")[0].content, "I like Python");
});

test("map: returned history is a copy (callers cannot change stored data)", () => {
  const memory = createMapMemory();
  memory.saveTurn("a", "Hi", "Hello");
  memory.getHistory("a").push({ role: "user", content: "injected" });
  assert.equal(memory.getHistory("a").length, 2);
});

test("array: history is shared across ids (the demonstrated risk)", () => {
  const memory = createArrayMemory();
  memory.saveTurn("chat-A", "I like JavaScript", "Noted");
  memory.saveTurn("chat-B", "I like Python", "Noted");
  assert.equal(memory.getHistory("chat-A").length, 4);
});

test("stateless: never remembers", () => {
  const memory = createStatelessMemory();
  memory.saveTurn("a", "Hi", "Hello");
  assert.deepEqual(memory.getHistory("a"), []);
});

test("factory rejects unknown modes", () => {
  assert.throws(() => createMemoryStore("redis"), /MEMORY_MODE must be one of/);
});
