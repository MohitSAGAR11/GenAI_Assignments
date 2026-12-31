import { LIMITS, Rubric } from "../models/Rubric.js";
import { badRequest } from "../utils/AppError.js";
import { requireText } from "../utils/validators.js";

function validateRubricInput(body = {}) {
  const title = requireText(body.title, "title", LIMITS.title);
  const assignmentInstructions = requireText(body.assignmentInstructions, "assignmentInstructions", LIMITS.instructions);
  if (!Array.isArray(body.criteria) || body.criteria.length < 1 || body.criteria.length > LIMITS.maxCriteria) {
    throw badRequest(`criteria must be an array of 1 to ${LIMITS.maxCriteria} items.`);
  }
  const criteria = body.criteria.map((criterion, index) => ({
    name: requireText(criterion?.name, `criteria[${index}].name`, LIMITS.criterionName),
    description: requireText(criterion?.description, `criteria[${index}].description`, LIMITS.criterionDescription),
  }));
  return { title, criteria, assignmentInstructions };
}

// POST /api/rubrics
export async function createRubric(req, res) {
  const rubric = await Rubric.create(validateRubricInput(req.body));
  res.status(201).json(rubric);
}

// GET /api/rubrics
export async function listRubrics(req, res) {
  res.json(await Rubric.find().sort({ createdAt: -1 }).limit(100).lean());
}
