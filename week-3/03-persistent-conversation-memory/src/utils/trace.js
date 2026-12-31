const preview = (text) => {
  const single = String(text).replace(/\s+/g, " ").trim();
  return single.length > 70 ? `${single.slice(0, 70)}…` : single;
};

// Prints what the model receives (synthetic data only, never keys).
export function traceModelInput(conversationId, messages) {
  if (process.env.TRACE_MODEL_INPUT !== "true") return;
  console.log(`\n[trace] conversation ${conversationId} → ${messages.length} message(s) sent to the model`);
  messages.forEach((m, i) => console.log(`  ${String(i + 1).padStart(2)}. ${m.role.padEnd(9)} ${preview(m.content)}`));
}
