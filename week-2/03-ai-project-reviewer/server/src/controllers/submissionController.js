import { Rubric } from "../models/Rubric.js";
import { SUBMISSION_LIMITS, Submission } from "../models/Submission.js";
import { notFound } from "../utils/AppError.js";
import { optionalText, requireObjectId, requireText } from "../utils/validators.js";

// POST /api/submissions
export async function createSubmission(req, res) {
  const body = req.body ?? {};
  const rubricId = requireObjectId(body.rubricId, "rubricId");
  const projectName = requireText(body.projectName, "projectName", SUBMISSION_LIMITS.projectName);
  const summary = requireText(body.summary, "summary", SUBMISSION_LIMITS.summary);
  const codeExcerpt = optionalText(body.codeExcerpt, "codeExcerpt", SUBMISSION_LIMITS.codeExcerpt);

  if (!(await Rubric.exists({ _id: rubricId }))) throw notFound("Rubric not found.");

  const submission = await Submission.create({ rubricId, projectName, summary, codeExcerpt });
  res.status(201).json(submission);
}

// GET /api/submissions
export async function listSubmissions(req, res) {
  const submissions = await Submission.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("rubricId", "title")
    .lean();
  res.json(submissions);
}
