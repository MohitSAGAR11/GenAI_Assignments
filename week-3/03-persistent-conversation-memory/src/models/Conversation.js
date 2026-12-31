import mongoose from "mongoose";

export const MAX_TITLE_LENGTH = 100;

const conversationSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true }, // the client's conversation ID (e.g. a UUID), not an ObjectId
    title: { type: String, required: true, maxlength: MAX_TITLE_LENGTH },
  },
  { timestamps: true, versionKey: false },
);

export const Conversation = mongoose.model("Conversation", conversationSchema);
