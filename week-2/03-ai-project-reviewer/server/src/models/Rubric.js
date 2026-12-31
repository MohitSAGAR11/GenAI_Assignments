import mongoose from "mongoose";

export const LIMITS = { title: 120, criterionName: 80, criterionDescription: 500, instructions: 5000, maxCriteria: 10 };

const criterionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: LIMITS.criterionName },
    description: { type: String, required: true, trim: true, maxlength: LIMITS.criterionDescription },
  },
  { _id: false },
);

const rubricSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: LIMITS.title },
    criteria: {
      type: [criterionSchema],
      validate: {
        validator: (criteria) => criteria.length >= 1 && criteria.length <= LIMITS.maxCriteria,
        message: `A rubric needs 1 to ${LIMITS.maxCriteria} criteria.`,
      },
    },
    assignmentInstructions: { type: String, required: true, trim: true, maxlength: LIMITS.instructions },
  },
  { timestamps: true },
);

export const Rubric = mongoose.model("Rubric", rubricSchema);
