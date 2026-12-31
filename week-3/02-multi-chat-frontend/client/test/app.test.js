import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { createServer } from "vite";

// Renders the real <App /> in StrictMode inside jsdom, with fetch replaced by a queue of pending calls.
let vite;
let App;
let React;
let createRoot;
let root;
let calls;

before(async () => {
  const { window } = new JSDOM('<div id="root"></div>', { url: "http://localhost/" });
  window.Element.prototype.scrollIntoView = () => {};
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  React = await import("react");
  ({ createRoot } = await import("react-dom/client"));
  vite = await createServer({
    root: fileURLToPath(new URL("..", import.meta.url)),
    logLevel: "error",
    server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true },
    appType: "custom",
  });
  App = (await vite.ssrLoadModule("/src/App.jsx")).default;
});
after(() => vite.close());

beforeEach(async () => {
  calls = [];
  globalThis.fetch = (url, options) =>
    new Promise((resolve, reject) => {
      const body = options.body ? JSON.parse(options.body) : null;
      calls.push({ url, method: options.method, body, resolve, reject });
    });
  root = createRoot(document.getElementById("root"));
  await React.act(() => root.render(React.createElement(React.StrictMode, null, React.createElement(App))));
});
afterEach(() => React.act(() => root.unmount()));

const all = (selector) => [...document.querySelectorAll(selector)];
const button = (label) => all("button").find((b) => b.textContent.includes(label));
const click = (element) => React.act(async () => element.click());
const bubbles = () => all(".bubble p").map((p) => p.textContent);
const activeId = () => document.querySelector(".chat-id").textContent.replace("conversationId: ", "");
const errorText = () => all(".error").map((e) => e.textContent).join(" ");

async function submit(text) {
  const textarea = document.querySelector("textarea");
  await React.act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set.call(textarea, text);
    textarea.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await click(document.querySelector('button[type="submit"]'));
}

const settle = (call, status, data) =>
  React.act(async () => call.resolve(new Response(data ? JSON.stringify(data) : null, { status })));
const reply = (call, response) => settle(call, 200, { conversationId: call.body.conversationId, response });

test("one chat keeps one UUID, a new chat gets another, and switching back restores the transcript", async () => {
  await submit("A one");
  await reply(calls[0], "reply one");
  await submit("A two");
  await reply(calls[1], "reply two");
  const idA = calls[0].body.conversationId;
  assert.equal(calls[1].body.conversationId, idA);

  await click(button("New chat"));
  assert.equal(all(".chat-link").length, 2);
  assert.deepEqual(bubbles(), []);
  await submit("B one");
  assert.notEqual(calls[2].body.conversationId, idA);
  assert.equal(calls[2].body.conversationId, activeId());
  await reply(calls[2], "reply B");

  await click(button("A one"));
  assert.deepEqual(bubbles(), ["A one", "reply one", "A two", "reply two"]);
  await submit("A three");
  assert.equal(calls[3].body.conversationId, idA);
  await reply(calls[3], "reply three");
});

test("sending, switching, New chat and Delete are locked while a reply is pending", async () => {
  await click(button("New chat"));
  await submit("question");
  assert.ok(all("button").every((b) => b.disabled));
  assert.ok(document.querySelector("textarea").disabled);
  assert.match(document.querySelector(".messages").textContent, /Tutor is thinking/);
  await reply(calls[0], "answer");
  assert.ok(all("button").every((b) => !b.disabled));
});

test("a 502 shows the error, returns the text to the input and adds no assistant message", async () => {
  await submit("will fail");
  await settle(calls[0], 502, { error: "The AI tutor is unavailable." });
  assert.match(errorText(), /The AI tutor is unavailable/);
  assert.deepEqual(bubbles(), []);
  assert.equal(document.querySelector("textarea").value, "will fail");
});

test("blank input shows a validation error and sends nothing", async () => {
  await submit("   ");
  assert.match(errorText(), /Type a message before sending/);
  assert.equal(calls.length, 0);
});

test("the UI is locked while a delete is in flight, then a fresh chat replaces the last one", async () => {
  const oldId = activeId();
  await submit("  "); // leaves a validation error that the delete must clear
  await click(button("Delete chat"));
  assert.equal(calls[0].method, "DELETE");
  assert.ok(calls[0].url.endsWith(oldId));
  assert.ok(all("button").every((b) => b.disabled));
  assert.ok(!document.querySelector(".messages").textContent.includes("Tutor is thinking"));

  await settle(calls[0], 204);
  assert.notEqual(activeId(), oldId);
  assert.equal(all(".chat-link").length, 1);
  assert.equal(errorText(), "");
  assert.ok(all("button").every((b) => !b.disabled));
});

test("a failed delete keeps the chat and shows a readable error", async () => {
  const id = activeId();
  await click(button("Delete chat"));
  await React.act(async () => calls[0].reject(new TypeError("Failed to fetch")));
  assert.equal(activeId(), id);
  assert.match(errorText(), /Cannot reach the server/);
  assert.ok(!button("Delete chat").disabled);
});
