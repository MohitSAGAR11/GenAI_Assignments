import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";
import { getHistory, saveTurn } from "../services/historyService.js";
import { buildModelMessages } from "../services/messageBuilder.js";
import { traceModelInput } from "../utils/trace.js";
import { requireConversationId, requirePrompt } from "../utils/validators.js";

// POST /api/tutor/chat — same request/response contract as the Map version.
export async function chat(req, res) {
  const conversationId = requireConversationId(req.body?.conversationId);
  const prompt = requirePrompt(req.body?.prompt);

  const history = await getHistory(conversationId); // DB error → 500
  const messages = buildModelMessages({ systemPrompt: TUTOR_SYSTEM_PROMPT, history, prompt });
  traceModelInput(conversationId, messages);

  const response = await req.app.locals.llm.chat(messages); // provider error → 502, nothing written

  await saveTurn(conversationId, prompt, response); // DB error → 500, never a false success
  res.json({ conversationId, response });
}
