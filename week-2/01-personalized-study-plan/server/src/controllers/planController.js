import crypto from "node:crypto";
import { StudyGoal } from "../models/StudyGoal.js";
import { MAX_PLAN_LENGTH, StudyPlan } from "../models/StudyPlan.js";
import { generateStudyPlan } from "../services/plannerService.js";
import { badRequest, conflict, notFound } from "../utils/AppError.js";
import { getPlanWindow } from "../utils/studyDays.js";
import { isObjectId, isUuid, requireText } from "../utils/validators.js";

async function findGoalOr404(goalId) {
  if (!isObjectId(goalId)) throw badRequest("goalId must be a valid MongoDB ObjectId.");
  const goal = await StudyGoal.findById(goalId).lean();
  if (!goal) throw notFound("Goal not found.");
  return goal;
}

// POST /api/plans/preview — generate only, NEVER save.
export async function previewPlan(req, res) {
  const goal = await findGoalOr404(req.body?.goalId);
  const window = getPlanWindow(goal); // throws 400 before any model call

  const generatedPlan = await generateStudyPlan(req.app.locals.llm, goal, window);

  res.json({
    goalId: String(goal._id),
    days: window.days,
    availableHours: window.availableHours,
    goalVersion: goal.updatedAt.toISOString(),
    previewId: crypto.randomUUID(), // bonus: idempotency key for confirm
    generatedPlan,
  });
}

function validateConfirmBody(body = {}) {
  const { goalId, goalVersion, generatedPlan, previewId } = body;

  if (!isObjectId(goalId)) throw badRequest("goalId must be a valid MongoDB ObjectId.");
  if (typeof goalVersion !== "string" || Number.isNaN(Date.parse(goalVersion))) {
    throw badRequest("goalVersion must be the ISO date returned by the preview.");
  }
  if (previewId !== undefined && !isUuid(previewId)) {
    throw badRequest("previewId must be the UUID returned by the preview.");
  }

  return {
    goalId,
    goalVersion: new Date(goalVersion),
    generatedPlan: requireText(generatedPlan, "generatedPlan", MAX_PLAN_LENGTH),
    previewId,
  };
}

// POST /api/plans/confirm — save the student-approved draft, NO model call.
export async function confirmPlan(req, res) {
  const input = validateConfirmBody(req.body);
  const goal = await findGoalOr404(input.goalId);

  if (goal.updatedAt.getTime() !== input.goalVersion.getTime()) {
    throw conflict("This goal changed after the preview was generated. Generate a new preview before saving.");
  }
  getPlanWindow(goal); // revalidate: the deadline may have passed since the preview

  if (input.previewId) {
    const existing = await StudyPlan.findOne({ previewId: input.previewId }).lean();
    if (existing && String(existing.goalId) === String(goal._id)) {
      return res.status(200).json(existing); // same preview confirmed again → return the saved plan
    }
    if (existing) throw conflict("This preview ID belongs to another goal.");
  }

  try {
    const plan = await StudyPlan.create({
      goalId: goal._id,
      generatedPlan: input.generatedPlan,
      source: "ai",
      ...(input.previewId && { previewId: input.previewId }),
    });
    return res.status(201).json(plan);
  } catch (error) {
    if (error.code === 11000) throw conflict("This preview has already been saved.");
    throw error;
  }
}

// GET /api/plans?goalId=... — saved plans for the Plans page.
export async function listPlans(req, res) {
  const { goalId } = req.query;
  const filter = {};
  if (goalId !== undefined) {
    if (!isObjectId(goalId)) throw badRequest("goalId must be a valid MongoDB ObjectId.");
    filter.goalId = goalId;
  }
  const plans = await StudyPlan.find(filter).sort({ createdAt: -1 }).limit(50).lean();
  res.json(plans);
}
