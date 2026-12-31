import mongoose from "mongoose";

export const SUBMISSION_LIMITS = { projectName: 120, summary: 5000, codeExcerpt: 15000 };

const submissionSchema = new mongoose.Schema(
  {
    rubricId: { type: mongoose.Schema.Types.ObjectId, ref: "Rubric", required: true, index: true },
    projectName: { type: String, required: true, trim: true, maxlength: SUBMISSION_LIMITS.projectName },
    summary: { type: String, required: true, maxlength: SUBMISSION_LIMITS.summary },
    codeExcerpt: { type: String, default: "", maxlength: SUBMISSION_LIMITS.codeExcerpt },
    status: { type: String, enum: ["pending", "reviewed"], default: "pending" },
  },
  { timestamps: true },
);

export const Submission = mongoose.model("Submission", submissionSchema);
