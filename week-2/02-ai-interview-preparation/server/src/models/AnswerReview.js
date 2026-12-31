import mongoose from "mongoose";
import { MAX_AI_TEXT_LENGTH } from "../utils/limits.js";

export const RUBRIC_TYPES = ["conceptual", "coding"];
export const MAX_QUESTION_LENGTH = 1000;
export const MAX_ANSWER_LENGTH = 5000;

const answerReviewSchema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true, index: true },
    question: { type: String, required: true, maxlength: MAX_QUESTION_LENGTH },
    answer: { type: String, required: true, maxlength: MAX_ANSWER_LENGTH },
    rubricType: { type: String, enum: RUBRIC_TYPES, default: "conceptual" },
    feedback: { type: String, required: true, maxlength: MAX_AI_TEXT_LENGTH },
  },
  { timestamps: true },
);

export const AnswerReview = mongoose.model("AnswerReview", answerReviewSchema);
