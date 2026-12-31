import { AnswerReview, MAX_ANSWER_LENGTH, MAX_QUESTION_LENGTH, RUBRIC_TYPES } from "../models/AnswerReview.js";
import { PracticeSet } from "../models/PracticeSet.js";
import { evaluateAnswer } from "../services/answerEvaluatorService.js";
import { findProfileOr404 } from "../services/profileService.js";
import { generateQuestions } from "../services/questionGeneratorService.js";
import { badRequest } from "../utils/AppError.js";
import { requireIntegerInRange, requireObjectId, requireText } from "../utils/validators.js";

// POST /api/practice/generate  { profileId, questionCount }
export async function generatePractice(req, res) {
  const body = req.body ?? {};
  requireObjectId(body.profileId, "profileId");
  const questionCount = requireIntegerInRange(body.questionCount, "questionCount", 1, 10);
  const profile = await findProfileOr404(body.profileId);

  const questionsText = await generateQuestions(req.app.locals.llm, profile, questionCount);

  const practiceSet = await PracticeSet.create({ profileId: profile._id, questionCount, questionsText });
  res.status(201).json(practiceSet);
}

// POST /api/practice/review  { profileId, question, answer, rubricType? }
export async function reviewAnswer(req, res) {
  const body = req.body ?? {};
  requireObjectId(body.profileId, "profileId");
  const question = requireText(body.question, "question", MAX_QUESTION_LENGTH);
  const answer = requireText(body.answer, "answer", MAX_ANSWER_LENGTH);
  const rubricType = body.rubricType ?? "conceptual";
  if (!RUBRIC_TYPES.includes(rubricType)) {
    throw badRequest(`rubricType must be one of: ${RUBRIC_TYPES.join(", ")}.`);
  }
  const profile = await findProfileOr404(body.profileId);

  const feedback = await evaluateAnswer(req.app.locals.llm, { profile, question, answer, rubricType });

  const review = await AnswerReview.create({ profileId: profile._id, question, answer, rubricType, feedback });
  res.status(201).json(review);
}
