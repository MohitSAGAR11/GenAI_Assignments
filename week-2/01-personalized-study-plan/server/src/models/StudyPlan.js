import mongoose from "mongoose";

export const MAX_PLAN_LENGTH = 50000;

const studyPlanSchema = new mongoose.Schema(
  {
    goalId: { type: mongoose.Schema.Types.ObjectId, ref: "StudyGoal", required: true, index: true },
    generatedPlan: { type: String, required: true, maxlength: MAX_PLAN_LENGTH },
    source: { type: String, required: true, enum: ["ai", "manual"] },
    // Bonus: identifies the preview this plan came from, so a double click cannot save it twice.
    previewId: { type: String },
  },
  { timestamps: true },
);

// "sparse" ignores plans without previewId; "unique" blocks two plans from the same preview.
studyPlanSchema.index({ previewId: 1 }, { unique: true, sparse: true });

export const StudyPlan = mongoose.model("StudyPlan", studyPlanSchema);
