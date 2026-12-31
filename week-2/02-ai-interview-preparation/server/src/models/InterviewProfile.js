import mongoose from "mongoose";

export const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Advanced"];
export const MAX_TOPICS = 15;

const interviewProfileSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    experienceLevel: { type: String, required: true, enum: EXPERIENCE_LEVELS },
    topics: {
      type: [{ type: String, trim: true, maxlength: 60 }],
      validate: {
        validator: (topics) => Array.isArray(topics) && topics.length >= 1 && topics.length <= MAX_TOPICS && topics.every(Boolean),
        message: `topics must contain 1 to ${MAX_TOPICS} non-empty values.`,
      },
    },
  },
  { timestamps: true },
);

export const InterviewProfile = mongoose.model("InterviewProfile", interviewProfileSchema);
