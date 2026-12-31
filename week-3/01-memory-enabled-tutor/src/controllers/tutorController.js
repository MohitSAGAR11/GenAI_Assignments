import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";
import { buildModelMessages } from "../services/messageBuilder.js";
import { traceModelInput } from "../utils/trace.js";
import { requireConversationId, requirePrompt } from "../utils/validators.js";

// POST /api/tutor/chat
export async function chat(req, res) {
  const conversationId = requireConversationId(req.body?.conversationId);
  const prompt = requirePrompt(req.body?.prompt);
  const { llm, memory } = req.app.locals;

  // 1. Read previous turns (the current prompt is NOT in memory yet).
  const history = memory.getHistory(conversationId);

  // 2. Assemble system + history + current prompt, in chronological order.
  const messages = buildModelMessages({ systemPrompt: TUTOR_SYSTEM_PROMPT, history, prompt });
  traceModelInput(`${memory.mode} memory · conversation ${conversationId}`, messages);

  // 3. Call the model. On failure this throws 502 and step 4 never runs.
  const response = await llm.chat(messages);

  // 4. Store the user + assistant pair only after a successful, non-empty answer.
  memory.saveTurn(conversationId, prompt, response);

  res.json({ conversationId, response });
}

// DELETE /api/tutor/conversations/:id
export function clearConversation(req, res) {
  const conversationId = requireConversationId(req.params.id);
  req.app.locals.memory.clear(conversationId);
  res.status(204).end();
}
