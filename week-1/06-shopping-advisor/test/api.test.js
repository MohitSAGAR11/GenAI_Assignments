import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const port = 4106,
  url = `http://127.0.0.1:${port}/shopping/chat`;
let server;

async function waitForServer() {
  const deadline = Date.now() + 5000;
  let lastError;

  while (Date.now() < deadline) {
    try {
      await fetch(url, { method: "POST" });
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }

  throw new Error(`Server did not start: ${lastError}`);
}

before(async () => {
  server = spawn(process.execPath, ["src/server.js"], {
    env: { ...process.env, PORT: port },
  });
  await waitForServer();
});
after(() => server.kill());
for (const body of [
  {},
  { prompt: "" },
  { prompt: " " },
  { prompt: 1 },
  { prompt: null },
])
  test("rejects invalid prompt", async () =>
    assert.equal(
      (
        await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        })
      ).status,
      400,
    ));
