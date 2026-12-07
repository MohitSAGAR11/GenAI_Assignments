import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const port = 4101,
  url = `http://127.0.0.1:${port}/support/reply`;
let server;
before(async () => {
  server = spawn(process.execPath, ["src/server.js"], {
    env: { ...process.env, PORT: port },
  });
  await new Promise((r) => setTimeout(r, 500));
});
after(() => server.kill());
for (const [name, body] of [
  ["empty", {}],
  ["blank name", { customerName: " ", complaint: "x", tone: "professional" }],
  [
    "blank complaint",
    { customerName: "A", complaint: " ", tone: "professional" },
  ],
  ["bad tone", { customerName: "A", complaint: "x", tone: "casual" }],
  ["missing tone", { customerName: "A", complaint: "x" }],
])
  test(name, async () =>
    assert.equal(
      (
        await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        })
      ).status,
      400,
    ),
  );
