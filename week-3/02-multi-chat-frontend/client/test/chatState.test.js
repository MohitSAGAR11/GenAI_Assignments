import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addChat, appendAssistantMessage, appendUserMessage, createChat, createInitialState,
  markSendFailed, removeChat, selectChat, titleFromPrompt,
} from "../src/chatState.js";

test("new chat has its own id and an empty transcript", () => {
  const state = createInitialState();
  const next = addChat(state, createChat());
  assert.notEqual(next.activeId, state.activeId);
  assert.deepEqual(next.chatsById[next.activeId].messages, []);
});

test("switching restores the selected transcript", () => {
  const s1 = createInitialState();
  const chatA = s1.activeId;
  const s2 = appendUserMessage(s1, chatA, { id: "m1", role: "user", content: "About A" });
  const s3 = addChat(s2, createChat());
  const s4 = selectChat(s3, chatA);
  assert.equal(s4.chatsById[s4.activeId].messages[0].content, "About A");
});

test("reply goes to the originating chat even if another chat is active", () => {
  const s1 = createInitialState();
  const chatA = s1.activeId;
  const s2 = addChat(s1, createChat()); // B is now active
  const s3 = appendAssistantMessage(s2, chatA, { id: "r1", role: "assistant", content: "Reply for A" });
  assert.equal(s3.chatsById[chatA].messages.length, 1);
  assert.equal(s3.chatsById[s3.activeId].messages.length, 0);
});

test("first message becomes the title; failure removes the unsent message", () => {
  const s1 = createInitialState();
  const id = s1.activeId;
  const s2 = appendUserMessage(s1, id, { id: "m1", role: "user", content: "Explain React hooks please" });
  assert.equal(s2.chatsById[id].title, "Explain React hooks please");
  const s3 = markSendFailed(s2, id, "m1", "AI unavailable", "New chat");
  assert.equal(s3.chatsById[id].messages.length, 0);
  assert.equal(s3.chatsById[id].error, "AI unavailable");
});

test("state updates are immutable", () => {
  const s1 = createInitialState();
  const s2 = appendUserMessage(s1, s1.activeId, { id: "m1", role: "user", content: "x" });
  assert.equal(s1.chatsById[s1.activeId].messages.length, 0);
  assert.notEqual(s1, s2);
});

test("long titles are truncated; deleting the last chat leaves a fresh one", () => {
  assert.equal(titleFromPrompt("a".repeat(50)).length, 41);
  const s1 = createInitialState();
  const replacement = createChat();
  const s2 = removeChat(s1, s1.activeId, replacement);
  assert.deepEqual(removeChat(s1, s1.activeId, replacement), s2); // same result when StrictMode runs it twice
  assert.deepEqual(s2.order, [replacement.id]);
  assert.notEqual(s2.activeId, s1.activeId);
});
