import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import net from "node:net";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { InterviewProfile } from "../src/models/InterviewProfile.js";

const TEST_DB_URI = process.env.MONGODB_URI_TEST || "mongodb://127.0.0.1:27017/interview_prep_test";
const SERVER_ROOT = fileURLToPath(new URL("..", import.meta.url));

function runScript(script, env = {}) {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [script],
      { cwd: SERVER_ROOT, env: { ...process.env, MONGODB_URI: TEST_DB_URI, ...env }, timeout: 20_000 },
      (error, stdout, stderr) => resolve({ code: error ? error.code : 0, stdout, stderr }),
    );
  });
}

before(async () => {
  await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 5000 });
  await InterviewProfile.deleteMany({});
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("seeding twice keeps user profiles and creates no duplicates", async () => {
  const mine = await InterviewProfile.create({ role: "Frontend Developer", experienceLevel: "Beginner", topics: ["CSS"] });
  assert.equal((await runScript("scripts/seed.js")).code, 0);
  assert.equal((await runScript("scripts/seed.js")).code, 0);
  assert.ok(await InterviewProfile.exists({ _id: mine._id }));
  assert.equal(await InterviewProfile.countDocuments(), 5);
});

test("server exits with an error when its port is already in use", async () => {
  const blocker = net.createServer().listen(0);
  await once(blocker, "listening");
  const result = await runScript("src/index.js", { GEMINI_API_KEY: "dummy", PORT: String(blocker.address().port) });
  blocker.close();
  assert.equal(result.code, 1);
  assert.match(result.stderr, /EADDRINUSE/);
  assert.doesNotMatch(result.stdout, /API listening/);
});
