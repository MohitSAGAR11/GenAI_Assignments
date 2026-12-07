import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const port = 4102,
  url = `http://127.0.0.1:${port}/interview/evaluate`;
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
  { topic: "", difficulty: "a", question: "q", candidateAnswer: "a" },
  { topic: "x", difficulty: "", question: "q", candidateAnswer: "a" },
  { topic: "x", difficulty: "a", question: "", candidateAnswer: "a" },
  { topic: "x", difficulty: "a", question: "q", candidateAnswer: "" },
])
  test("rejects invalid payload", async () =>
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
