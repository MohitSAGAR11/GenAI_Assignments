import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";
import { requireConversationId, requirePrompt } from "../utils/validators.js";

function trace(conversationId, messages) {
  if (process.env.TRACE_MODEL_INPUT !== "true") return;
  console.log(`\n[trace] conversation ${conversationId} → ${messages.length} message(s)`);
  messages.forEach((m, i) => console.log(`  ${i + 1}. ${m.role.padEnd(9)} ${m.content.replace(/\s+/g, " ").slice(0, 60)}`));
}

// POST /api/tutor/chat
export async function chat(req, res) {
  const conversationId = requireConversationId(req.body?.conversationId);
  const prompt = requirePrompt(req.body?.prompt);
  const { llm, memory } = req.app.locals;

  const messages = [
    { role: "system", content: TUTOR_SYSTEM_PROMPT },
    ...memory.getHistory(conversationId),
    { role: "user", content: prompt },
  ];
  trace(conversationId, messages);

  const response = await llm.chat(messages); // throws 502 → nothing stored
  memory.saveTurn(conversationId, prompt, response);
  res.json({ conversationId, response });
}

// DELETE /api/tutor/conversations/:id (used by the bonus "Delete chat" action)
export function clearConversation(req, res) {
  req.app.locals.memory.clear(requireConversationId(req.params.id));
  res.status(204).end();
}
