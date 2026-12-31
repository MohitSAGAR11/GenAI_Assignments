import { StudyGoal } from "../models/StudyGoal.js";
import { badRequest, notFound } from "../utils/AppError.js";
import { isObjectId } from "../utils/validators.js";

const EDITABLE_FIELDS = ["title", "topics", "deadline", "hoursPerDay", "proficiency"];

// Copy only known fields from the request body (never trust extra client fields such as _id or updatedAt).
function pickGoalFields(body = {}) {
  return Object.fromEntries(
    EDITABLE_FIELDS.filter((field) => body[field] !== undefined).map((field) => [field, body[field]]),
  );
}

export async function createGoal(req, res) {
  const goal = await StudyGoal.create(pickGoalFields(req.body));
  res.status(201).json(goal);
}

export async function listGoals(req, res) {
  const goals = await StudyGoal.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json(goals);
}

export async function updateGoal(req, res) {
  const { id } = req.params;
  if (!isObjectId(id)) throw badRequest("Invalid goal ID.");

  const goal = await StudyGoal.findByIdAndUpdate(id, pickGoalFields(req.body), {
    returnDocument: "after",
    runValidators: true,
  });
  if (!goal) throw notFound("Goal not found.");
  res.json(goal);
}
