import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { StudyGoal } from "../src/models/StudyGoal.js";
import { StudyPlan } from "../src/models/StudyPlan.js";
import { createLlmService } from "../src/services/llmService.js";

const TEST_DB_URI = process.env.MONGODB_URI_TEST || "mongodb://127.0.0.1:27017/study_plan_generator_test";

// Fake LangChain model: records calls and returns whatever the test sets.
const fakeModel = {
  calls: 0,
  reply: "Day 1: Hooks (60 min) + practice (30 min)",
  fail: false,
  lastMessages: [],
  async invoke(messages) {
    this.calls += 1;
    this.lastMessages = messages;
    if (this.fail) throw new Error("provider down");
    return { content: this.reply };
  },
};

let server;
let baseUrl;

before(async () => {
  await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 5000 });
  await StudyPlan.syncIndexes();
  server = createApp({ llm: createLlmService(fakeModel) }).listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await StudyGoal.deleteMany({});
  await StudyPlan.deleteMany({});
  Object.assign(fakeModel, { calls: 0, reply: "Day 1: Hooks (60 min) + practice (30 min)", fail: false });
});

after(async () => {
  server.closeAllConnections();
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

async function api(method, path, body) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}

function utcDateFromToday(offsetDays) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays));
}

const createGoal = (overrides = {}) =>
  StudyGoal.create({
    title: "Learn React",
    topics: ["Hooks", "Routing", "Redux"],
    deadline: utcDateFromToday(4),
    hoursPerDay: 1.5,
    proficiency: "Beginner",
    ...overrides,
  });

test("preview: 5 days, 7.5 hours, prompt contains the budget, nothing saved", async () => {
  const goal = await createGoal();
  const { status, body } = await api("POST", "/api/plans/preview", { goalId: String(goal._id) });

  assert.equal(status, 200);
  assert.equal(body.days, 5);
  assert.equal(body.availableHours, 7.5);
  assert.equal(body.goalVersion, goal.updatedAt.toISOString());
  assert.match(fakeModel.lastMessages[1].content, /Number of study days: 5/);
  assert.match(fakeModel.lastMessages[1].content, /Total time budget: 7.5 hours/);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("deadline today gives a one-day preview", async () => {
  const goal = await createGoal({ deadline: utcDateFromToday(0) });
  const { body } = await api("POST", "/api/plans/preview", { goalId: String(goal._id) });
  assert.equal(body.days, 1);
});

test("past deadline and >30 days return 400 without calling the model", async () => {
  const past = await createGoal({ deadline: utcDateFromToday(-1) });
  const tooLong = await createGoal({ deadline: utcDateFromToday(30) }); // 31 inclusive days
  assert.equal((await api("POST", "/api/plans/preview", { goalId: String(past._id) })).status, 400);
  assert.equal((await api("POST", "/api/plans/preview", { goalId: String(tooLong._id) })).status, 400);
  assert.equal(fakeModel.calls, 0);
});

test("regenerating twice creates no StudyPlan documents", async () => {
  const goal = await createGoal();
  await api("POST", "/api/plans/preview", { goalId: String(goal._id) });
  await api("POST", "/api/plans/preview", { goalId: String(goal._id) });
  assert.equal(fakeModel.calls, 2);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm saves exactly one plan with the right goalId and no model call", async () => {
  const goal = await createGoal();
  const preview = (await api("POST", "/api/plans/preview", { goalId: String(goal._id) })).body;
  const callsAfterPreview = fakeModel.calls;

  const { status, body } = await api("POST", "/api/plans/confirm", {
    goalId: preview.goalId,
    goalVersion: preview.goalVersion,
    generatedPlan: preview.generatedPlan,
  });

  assert.equal(status, 201);
  assert.equal(body.goalId, String(goal._id));
  assert.equal(body.source, "ai");
  assert.equal(fakeModel.calls, callsAfterPreview);
  assert.equal(await StudyPlan.countDocuments(), 1);
});

test("goal edited after preview returns 409 and saves nothing", async () => {
  const goal = await createGoal();
  const preview = (await api("POST", "/api/plans/preview", { goalId: String(goal._id) })).body;
  await new Promise((resolve) => setTimeout(resolve, 10)); // ensure a different updatedAt
  await api("PUT", `/api/goals/${goal._id}`, { hoursPerDay: 2 });

  const { status } = await api("POST", "/api/plans/confirm", {
    goalId: preview.goalId,
    goalVersion: preview.goalVersion,
    generatedPlan: preview.generatedPlan,
  });
  assert.equal(status, 409);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("invalid ID returns 400, unknown ID returns 404", async () => {
  assert.equal((await api("POST", "/api/plans/preview", { goalId: "abc" })).status, 400);
  assert.equal((await api("POST", "/api/plans/preview", { goalId: "64b000000000000000000000" })).status, 404);
});

test("empty model answer or provider failure returns 502 and saves nothing", async () => {
  const goal = await createGoal();
  fakeModel.reply = "   ";
  assert.equal((await api("POST", "/api/plans/preview", { goalId: String(goal._id) })).status, 502);
  fakeModel.fail = true;
  assert.equal((await api("POST", "/api/plans/preview", { goalId: String(goal._id) })).status, 502);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm rejects blank text and text over 50,000 characters", async () => {
  const goal = await createGoal();
  const base = { goalId: String(goal._id), goalVersion: goal.updatedAt.toISOString() };
  assert.equal((await api("POST", "/api/plans/confirm", { ...base, generatedPlan: "   " })).status, 400);
  assert.equal((await api("POST", "/api/plans/confirm", { ...base, generatedPlan: "x".repeat(50001) })).status, 400);
});

test("bonus: confirming the same previewId twice keeps one plan", async () => {
  const goal = await createGoal();
  const preview = (await api("POST", "/api/plans/preview", { goalId: String(goal._id) })).body;
  const body = { goalId: preview.goalId, goalVersion: preview.goalVersion, generatedPlan: preview.generatedPlan, previewId: preview.previewId };
  assert.equal((await api("POST", "/api/plans/confirm", body)).status, 201);
  assert.equal((await api("POST", "/api/plans/confirm", body)).status, 200);
  assert.equal(await StudyPlan.countDocuments(), 1);
});

test("oversized body or undecodable URL returns 400, not 500", async () => {
  const goal = await createGoal();
  const base = { goalId: String(goal._id), goalVersion: goal.updatedAt.toISOString() };
  const oversized = await api("POST", "/api/plans/confirm", { ...base, generatedPlan: "x".repeat(300_000) });
  assert.equal(oversized.status, 400);
  assert.equal((await api("PUT", "/api/goals/%E0", { hoursPerDay: 2 })).status, 400);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm revalidates the date: an expired goal returns 400 and saves nothing", async () => {
  const goal = await createGoal({ deadline: utcDateFromToday(-1) });
  const { status } = await api("POST", "/api/plans/confirm", {
    goalId: String(goal._id),
    goalVersion: goal.updatedAt.toISOString(),
    generatedPlan: "Day 1: Hooks",
  });
  assert.equal(status, 400);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("database failure on confirm returns 500 without leaking details", async (t) => {
  const goal = await createGoal();
  t.mock.method(StudyPlan, "create", async () => {
    throw new Error("secret connection details");
  });
  t.mock.method(console, "error", () => {});
  const { status, body } = await api("POST", "/api/plans/confirm", {
    goalId: String(goal._id),
    goalVersion: goal.updatedAt.toISOString(),
    generatedPlan: "Day 1: Hooks",
  });
  assert.equal(status, 500);
  assert.doesNotMatch(body.error, /secret/);
});

test("creating or updating a goal with invalid fields returns 400 and keeps the stored goal", async () => {
  const goal = await createGoal();
  const invalidFields = [
    { title: "   " },
    { title: null },
    { topics: [] },
    { topics: null },
    { topics: [""] },
    { topics: [null] },
    { deadline: "not-a-date" },
    { deadline: null },
    { hoursPerDay: 0 },
    { hoursPerDay: 13 },
    { hoursPerDay: null },
    { proficiency: "Expert" },
  ];
  const valid = { title: "New goal", topics: ["Hooks"], deadline: "2030-01-01", hoursPerDay: 1, proficiency: "Beginner" };
  const accepted = [];
  for (const fields of invalidFields) {
    const created = await api("POST", "/api/goals", { ...valid, ...fields });
    const updated = await api("PUT", `/api/goals/${goal._id}`, fields);
    if (created.status !== 400) accepted.push(`POST ${JSON.stringify(fields)} -> ${created.status}`);
    if (updated.status !== 400) accepted.push(`PUT ${JSON.stringify(fields)} -> ${updated.status}`);
  }
  assert.deepEqual(accepted, []);
  assert.equal(await StudyGoal.countDocuments(), 1);
});
