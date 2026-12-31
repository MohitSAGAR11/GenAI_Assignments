import { MAX_FEEDBACK_LENGTH, Review } from "../models/Review.js";
import { Rubric } from "../models/Rubric.js";
import { Submission } from "../models/Submission.js";
import { generateDraftFeedback } from "../services/reviewGenerationService.js";
import { conflict, notFound } from "../utils/AppError.js";
import { requireObjectId, requireText } from "../utils/validators.js";

async function findSubmissionOr404(id) {
  requireObjectId(id, "submission id");
  const submission = await Submission.findById(id).lean();
  if (!submission) throw notFound("Submission not found.");
  return submission;
}

// POST /api/submissions/:id/reviews — fetch submission + rubric, generate, then persist a DRAFT.
export async function generateReview(req, res) {
  const submission = await findSubmissionOr404(req.params.id);
  const rubric = await Rubric.findById(submission.rubricId).lean();
  if (!rubric) throw notFound("The rubric for this submission no longer exists.");

  const draftFeedback = await generateDraftFeedback(req.app.locals.llm, { rubric, submission });

  // Always a NEW draft document: an approved review is never overwritten (bonus: compare drafts).
  const review = await Review.create({ submissionId: submission._id, draftFeedback, status: "draft" });
  res.status(201).json(review);
}

const markSubmissionReviewed = (submissionId) =>
  Submission.updateOne({ _id: submissionId }, { $set: { status: "reviewed" } });

// PATCH /api/reviews/:id/approve — explicit human approval, exactly once.
export async function approveReview(req, res) {
  const reviewId = requireObjectId(req.params.id, "review id");
  const finalFeedback = requireText(req.body?.finalFeedback, "finalFeedback", MAX_FEEDBACK_LENGTH);

  // Atomic conditional update: only a review that is still "draft" can change.
  const review = await Review.findOneAndUpdate(
    { _id: reviewId, status: "draft" },
    { $set: { status: "approved", finalFeedback, approvedAt: new Date() } },
    { returnDocument: "after", runValidators: true },
  );

  if (!review) {
    const existing = await Review.findById(reviewId).lean();
    if (!existing) throw notFound("Review not found.");
    // Repairs the submission if an earlier approval saved the review but failed before this step.
    await markSubmissionReviewed(existing.submissionId);
    throw conflict("This review has already been approved.");
  }

  await markSubmissionReviewed(review.submissionId);
  res.json(review);
}

// GET /api/submissions/:id/reviews — drafts and approved reviews, newest first.
export async function listReviews(req, res) {
  const submission = await findSubmissionOr404(req.params.id);
  const reviews = await Review.find({ submissionId: submission._id }).sort({ createdAt: -1 }).lean();
  res.json(reviews);
}
