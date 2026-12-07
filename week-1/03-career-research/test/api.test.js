import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const port = 4103,
  url = `http://127.0.0.1:${port}/career/analyze`;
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
  { targetRole: "", currentSkills: [], experienceLevel: "x", location: "x" },
  {
    targetRole: "x",
    currentSkills: "node",
    experienceLevel: "x",
    location: "x",
  },
  { targetRole: "x", currentSkills: [""], experienceLevel: "x", location: "x" },
  { targetRole: "x", currentSkills: [], experienceLevel: "", location: "x" },
])
  test("rejects invalid profile", async () =>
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
