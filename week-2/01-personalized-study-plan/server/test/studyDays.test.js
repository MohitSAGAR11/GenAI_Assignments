import { test } from "node:test";
import assert from "node:assert/strict";
import { countInclusiveDays, getPlanWindow } from "../src/utils/studyDays.js";

const today = new Date("2026-12-15T10:30:00Z");
const utc = (isoDate) => new Date(`${isoDate}T00:00:00Z`);

test("deadline four days after today gives 5 inclusive days and a 7.5 hour budget", () => {
  const window = getPlanWindow({ deadline: utc("2026-12-19"), hoursPerDay: 1.5 }, today);
  assert.equal(window.days, 5);
  assert.equal(window.availableHours, 7.5);
});

test("deadline today gives a one-day plan", () => {
  assert.equal(countInclusiveDays(today, utc("2026-12-15")), 1);
});

test("time of day does not change the calendar-day count", () => {
  assert.equal(countInclusiveDays(new Date("2026-12-15T23:59:00Z"), utc("2026-12-16")), 2);
});

test("past deadline is rejected with status 400", () => {
  assert.throws(() => getPlanWindow({ deadline: utc("2026-12-14"), hoursPerDay: 1 }, today), { status: 400 });
});

test("30 days is allowed, 31 days is rejected", () => {
  assert.equal(getPlanWindow({ deadline: utc("2027-01-13"), hoursPerDay: 1 }, today).days, 30);
  assert.throws(() => getPlanWindow({ deadline: utc("2027-01-14"), hoursPerDay: 1 }, today), { status: 400 });
});
