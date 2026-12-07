import test from "node:test";
import assert from "node:assert/strict";
import { getUniversityInformation } from "../src/university.js";
test("retrieves attendance", () =>
  assert.equal(getUniversityInformation("attendance").found, true));
test("normalizes input", () =>
  assert.equal(getUniversityInformation(" Library ").topic, "library"));
test("finds fee deadline", () =>
  assert.match(getUniversityInformation("fees").information, /December 5/));
test("handles unknown policy", () =>
  assert.equal(getUniversityInformation("hostel").found, false));
test("does not invent unknown facts", () =>
  assert.match(getUniversityInformation("wifi").information, /unavailable/i));
