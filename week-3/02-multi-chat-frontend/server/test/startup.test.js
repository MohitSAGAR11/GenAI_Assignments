import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

test("startup fails clearly when the port is already in use", async () => {
  const blocker = createServer().listen(0);
  await once(blocker, "listening");
  const child = spawn(process.execPath, [fileURLToPath(new URL("../src/index.js", import.meta.url))], {
    env: { ...process.env, GEMINI_API_KEY: "dummy", PORT: String(blocker.address().port) },
  });
  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  child.stderr.on("data", (chunk) => (output += chunk));
  const [code] = await once(child, "close");
  blocker.close();
  assert.equal(code, 1);
  assert.match(output, /Failed to start server: .*EADDRINUSE/);
  assert.doesNotMatch(output, /Tutor API on/);
});
