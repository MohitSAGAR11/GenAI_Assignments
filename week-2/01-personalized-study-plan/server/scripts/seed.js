import "dotenv/config";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db.js";
import { StudyGoal } from "../src/models/StudyGoal.js";

function utcDateFromToday(offsetDays) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays));
}

const SEED_GOALS = [
  { title: "Learn React fundamentals", topics: ["Hooks", "Routing", "Redux"], deadline: utcDateFromToday(4), hoursPerDay: 1.5, proficiency: "Beginner" },
  { title: "Same-day JavaScript revision", topics: ["Closures"], deadline: utcDateFromToday(0), hoursPerDay: 2, proficiency: "Intermediate" },
  { title: "Expired Node.js goal", topics: ["Streams"], deadline: utcDateFromToday(-2), hoursPerDay: 1, proficiency: "Beginner" },
  { title: "Too-long DSA goal", topics: ["Graphs", "DP"], deadline: utcDateFromToday(45), hoursPerDay: 2, proficiency: "Advanced" },
];

await connectDatabase(process.env.MONGODB_URI);
await StudyGoal.deleteMany({ title: { $in: SEED_GOALS.map((goal) => goal.title) } });
const goals = await StudyGoal.insertMany(SEED_GOALS);
goals.forEach((goal) => console.log(`${goal._id}  ${goal.title}  deadline=${goal.deadline.toISOString().slice(0, 10)}`));
await mongoose.disconnect();
