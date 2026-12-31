import "dotenv/config";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db.js";
import { InterviewProfile } from "../src/models/InterviewProfile.js";

const SEED_PROFILES = [
  { role: "Frontend Developer", experienceLevel: "Intermediate", topics: ["JavaScript", "React", "Browser APIs"] },
  { role: "Frontend Developer", experienceLevel: "Beginner", topics: ["JavaScript", "React", "Browser APIs"] },
  { role: "Frontend Developer", experienceLevel: "Advanced", topics: ["JavaScript", "React", "Browser APIs"] },
  { role: "Backend Developer", experienceLevel: "Intermediate", topics: ["Node.js", "Express", "MongoDB"] },
];

await connectDatabase(process.env.MONGODB_URI);
// Reuse existing profiles so re-seeding never deletes user data or orphans saved reviews.
for (const seed of SEED_PROFILES) {
  const profile = (await InterviewProfile.findOne(seed)) ?? (await InterviewProfile.create(seed));
  console.log(`${profile._id}  ${profile.role} (${profile.experienceLevel})`);
}

const count = await InterviewProfile.countDocuments({ role: "Frontend Developer" });
console.log(`Query check: ${count} Frontend Developer profiles`);
await mongoose.disconnect();
