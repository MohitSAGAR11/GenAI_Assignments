import { AnswerReview } from "../models/AnswerReview.js";
import { EXPERIENCE_LEVELS, InterviewProfile, MAX_TOPICS } from "../models/InterviewProfile.js";
import { PracticeSet } from "../models/PracticeSet.js";
import { findProfileOr404 } from "../services/profileService.js";
import { badRequest } from "../utils/AppError.js";
import { requireText } from "../utils/validators.js";

function validateProfileInput(body = {}) {
  const role = requireText(body.role, "role", 100);
  if (!EXPERIENCE_LEVELS.includes(body.experienceLevel)) {
    throw badRequest(`experienceLevel must be one of: ${EXPERIENCE_LEVELS.join(", ")}.`);
  }
  if (!Array.isArray(body.topics)) throw badRequest("topics must be an array of strings.");
  const topics = body.topics.map((topic) => requireText(topic, "Each topic", 60));
  if (topics.length < 1 || topics.length > MAX_TOPICS) {
    throw badRequest(`topics must contain 1 to ${MAX_TOPICS} values.`);
  }
  return { role, experienceLevel: body.experienceLevel, topics };
}

// POST /api/profiles
export async function createProfile(req, res) {
  const profile = await InterviewProfile.create(validateProfileInput(req.body));
  res.status(201).json(profile);
}

// GET /api/profiles
export async function listProfiles(req, res) {
  const profiles = await InterviewProfile.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json(profiles);
}

// GET /api/profiles/:id/reviews
export async function listProfileReviews(req, res) {
  const profile = await findProfileOr404(req.params.id);
  const reviews = await AnswerReview.find({ profileId: profile._id }).sort({ createdAt: -1 }).limit(100).lean();
  res.json(reviews);
}

// GET /api/profiles/:id/practice-sets (used by the Practice page to show the latest saved set)
export async function listProfilePracticeSets(req, res) {
  const profile = await findProfileOr404(req.params.id);
  const sets = await PracticeSet.find({ profileId: profile._id }).sort({ createdAt: -1 }).limit(20).lean();
  res.json(sets);
}
