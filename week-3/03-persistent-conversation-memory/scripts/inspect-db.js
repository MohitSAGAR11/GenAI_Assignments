import "dotenv/config";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db.js";
import { Conversation } from "../src/models/Conversation.js";
import { Message } from "../src/models/Message.js";

await connectDatabase(process.env.MONGODB_URI);
await Promise.all([Conversation.init(), Message.init()]); // creates the collections and index if the database is new

const conversationId = process.argv[2];
console.log("conversations:", await Conversation.countDocuments());
console.log("messages:", await Message.countDocuments());
console.log("message indexes:", JSON.stringify(await Message.collection.indexes(), null, 1));

if (conversationId) {
  console.log(`\nconversation ${conversationId}:`, await Conversation.findById(conversationId).lean());
  const rows = await Message.find({ conversationId }).sort({ createdAt: 1, _id: 1 }).lean();
  rows.forEach((m) => console.log(`  ${m.createdAt.toISOString()} ${m._id} ${m.role.padEnd(9)} ${m.content.slice(0, 50)}`));
}

await mongoose.disconnect();
