import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const ENTRY = fileURLToPath(new URL("../src/index.js", import.meta.url));

async function runServer(env) {
  // Run from the temp folder so a developer's own .env is never loaded.
  const child = spawn(process.execPath, [ENTRY], { cwd: tmpdir(), env: { ...process.env, ...env }, timeout: 20_000 });
  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  child.stderr.on("data", (chunk) => (output += chunk));
  const [code] = await once(child, "close");
  return { code, output };
}

test("startup fails with a clear error when the port is already in use", async () => {
  const blocker = createServer().listen(0);
  await once(blocker, "listening");
  try {
    const { code, output } = await runServer({ GEMINI_API_KEY: "dummy", PORT: String(blocker.address().port) });
    assert.equal(code, 1);
    assert.match(output, /Failed to start server:.*EADDRINUSE/);
    assert.doesNotMatch(output, /Tutor API on/);
  } finally {
    blocker.close();
  }
});

test("startup fails with a clear error when the API key is missing", async () => {
  const { code, output } = await runServer({ GEMINI_API_KEY: "", PORT: "0" });
  assert.equal(code, 1);
  assert.match(output, /GEMINI_API_KEY is missing/);
});
