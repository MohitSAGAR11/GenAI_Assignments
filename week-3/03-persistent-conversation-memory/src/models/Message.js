import mongoose from "mongoose";

export const MAX_MESSAGE_LENGTH = 50000;

const messageSchema = new mongoose.Schema(
  {
    // String reference to Conversation._id. NOT an enforced foreign key: MongoDB will not check it.
    conversationId: { type: String, required: true, ref: "Conversation" },
    role: { type: String, required: true, enum: ["user", "assistant"] },
    content: { type: String, required: true, maxlength: MAX_MESSAGE_LENGTH },
  },
  { timestamps: true, versionKey: false },
);

// Matches the history query: equality on conversationId, then sort by createdAt, then _id.
messageSchema.index({ conversationId: 1, createdAt: 1, _id: 1 });

export const Message = mongoose.model("Message", messageSchema);
