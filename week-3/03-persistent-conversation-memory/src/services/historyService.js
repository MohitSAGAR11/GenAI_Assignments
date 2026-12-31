import { Conversation, MAX_TITLE_LENGTH } from "../models/Conversation.js";
import { Message } from "../models/Message.js";

const LIST_LIMIT = 100;

// Async replacement for map.get(id): only this conversation, oldest first, only role + content.
export async function getHistory(conversationId) {
  const documents = await Message.find({ conversationId }, { role: 1, content: 1, _id: 0 })
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  return documents.map(({ role, content }) => ({ role, content }));
}

async function upsertConversation(conversationId, firstPrompt) {
  await Conversation.updateOne(
    { _id: conversationId },
    // $setOnInsert: the title is written ONLY when the document is created, so the original title is kept.
    // Mongoose timestamps add $set.updatedAt (every turn) and $setOnInsert.createdAt (first turn) automatically.
    { $setOnInsert: { title: firstPrompt.slice(0, MAX_TITLE_LENGTH) } },
    { upsert: true },
  );
}

// Called only after a successful model answer.
export async function saveTurn(conversationId, userContent, assistantContent) {
  try {
    await upsertConversation(conversationId, userContent);
  } catch (error) {
    // Two first turns for the same new ID at the same moment can both try to insert: retry once as an update.
    if (error.code !== 11000) throw error;
    await upsertConversation(conversationId, userContent);
  }

  // NOT atomic with the upsert above: if this insert fails, metadata exists without the new messages.
  await Message.insertMany([
    { conversationId, role: "user", content: userContent },
    { conversationId, role: "assistant", content: assistantContent },
  ]);
}

export async function conversationExists(conversationId) {
  return Boolean(await Conversation.exists({ _id: conversationId }));
}

export async function listConversations() {
  const conversations = await Conversation.find({}, { title: 1, updatedAt: 1 })
    .sort({ updatedAt: -1, _id: 1 })
    .limit(LIST_LIMIT)
    .lean();
  return conversations.map(({ _id, title, updatedAt }) => ({ id: _id, title, updatedAt }));
}
