import mongoose from "mongoose";

export const PROFICIENCY_LEVELS = ["Beginner", "Intermediate", "Advanced"];

const studyGoalSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    topics: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      validate: {
        validator: (topics) =>
          Array.isArray(topics) && topics.length >= 1 && topics.length <= 20 && topics.every(Boolean),
        message: "topics must contain 1 to 20 non-empty values.",
      },
    },
    deadline: { type: Date, required: true },
    hoursPerDay: { type: Number, required: true, min: 0.5, max: 12 },
    proficiency: { type: String, required: true, enum: PROFICIENCY_LEVELS },
  },
  { timestamps: true },
);

export const StudyGoal = mongoose.model("StudyGoal", studyGoalSchema);
