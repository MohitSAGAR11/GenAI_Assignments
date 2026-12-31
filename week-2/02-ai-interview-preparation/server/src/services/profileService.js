import { InterviewProfile } from "../models/InterviewProfile.js";
import { notFound } from "../utils/AppError.js";
import { requireObjectId } from "../utils/validators.js";

// Always fetch the real saved profile; never trust role/level/topics sent by the client.
export async function findProfileOr404(profileId) {
  requireObjectId(profileId, "profileId");
  const profile = await InterviewProfile.findById(profileId).lean();
  if (!profile) throw notFound("Interview profile not found.");
  return profile;
}
