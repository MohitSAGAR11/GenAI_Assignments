import mongoose from "mongoose";
import { MAX_AI_TEXT_LENGTH } from "../utils/limits.js";

const practiceSetSchema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true, index: true },
    questionCount: { type: Number, required: true, min: 1, max: 10 },
    questionsText: { type: String, required: true, maxlength: MAX_AI_TEXT_LENGTH },
  },
  { timestamps: true },
);

export const PracticeSet = mongoose.model("PracticeSet", practiceSetSchema);
