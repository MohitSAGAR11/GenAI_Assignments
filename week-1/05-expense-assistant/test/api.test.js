import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const port = 4105,
  url = `http://127.0.0.1:${port}/expenses/chat`;
let server;
before(async () => {
  server = spawn(process.execPath, ["src/server.js"], {
    env: { ...process.env, PORT: port },
  });
  await new Promise((r) => setTimeout(r, 500));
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
