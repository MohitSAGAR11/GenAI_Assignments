import { badRequest } from "./AppError.js";

export const MAX_PLAN_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Converts any date to "number of whole UTC days since 1970-01-01".
// The time of day is ignored, so 23:59 and 00:01 on the same UTC date give the same number.
export function toUtcDayNumber(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw badRequest("Invalid date.");
  }
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / MS_PER_DAY;
}

// Today and the deadline are BOTH counted: today → today = 1 day, today → today+4 = 5 days.
export function countInclusiveDays(today, deadline) {
  return toUtcDayNumber(deadline) - toUtcDayNumber(today) + 1;
}

export const formatUtcDate = (value) => new Date(value).toISOString().slice(0, 10);

// Business rules that the model must never decide: valid window + time budget.
export function getPlanWindow(goal, now = new Date()) {
  const days = countInclusiveDays(now, goal.deadline);

  if (days < 1) {
    throw badRequest("The goal deadline is in the past. Update the deadline before generating a plan.");
  }
  if (days > MAX_PLAN_DAYS) {
    throw badRequest(`Plans are limited to ${MAX_PLAN_DAYS} days; this goal needs ${days} days.`);
  }

  const availableHours = Math.round(days * goal.hoursPerDay * 100) / 100;

  return {
    days,
    hoursPerDay: goal.hoursPerDay,
    availableHours,
    startDate: formatUtcDate(now),
    deadline: formatUtcDate(goal.deadline),
  };
}
