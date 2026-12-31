import { conversationExists, getHistory, listConversations } from "../services/historyService.js";
import { notFound } from "../utils/AppError.js";
import { requireConversationId } from "../utils/validators.js";

// GET /api/conversations — most recently updated first. No model call.
export async function listAllConversations(req, res) {
  res.json(await listConversations());
}

// GET /api/conversations/:id/messages — chronological { role, content } list. No model call.
export async function getConversationMessages(req, res) {
  const conversationId = requireConversationId(req.params.id);
  if (!(await conversationExists(conversationId))) throw notFound("Conversation not found.");
  const messages = await getHistory(conversationId);
  res.json({ conversationId, messages });
}
