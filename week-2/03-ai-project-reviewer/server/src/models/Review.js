import mongoose from "mongoose";

export const MAX_FEEDBACK_LENGTH = 20000;

const reviewSchema = new mongoose.Schema(
  {
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Submission", required: true, index: true },
    draftFeedback: { type: String, required: true, maxlength: MAX_FEEDBACK_LENGTH }, // AI output, never edited
    finalFeedback: { type: String, maxlength: MAX_FEEDBACK_LENGTH }, // instructor text, set on approval
    status: { type: String, enum: ["draft", "approved"], default: "draft" },
    approvedAt: { type: Date },
  },
  { timestamps: true },
);

export const Review = mongoose.model("Review", reviewSchema);
