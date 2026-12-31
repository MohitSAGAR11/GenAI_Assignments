const PREVIEW_LENGTH = 70;

const preview = (text) => {
  const singleLine = String(text).replace(/\s+/g, " ").trim();
  return singleLine.length > PREVIEW_LENGTH ? `${singleLine.slice(0, PREVIEW_LENGTH)}…` : singleLine;
};

// Prints exactly what the model will receive, in order. Never logs keys or headers.
export function traceModelInput(label, messages) {
  if (process.env.TRACE_MODEL_INPUT !== "true") return;
  console.log(`\n[trace] ${label} → ${messages.length} message(s) sent to the model`);
  messages.forEach((message, index) => {
    console.log(`  ${String(index + 1).padStart(2)}. ${message.role.padEnd(9)} ${preview(message.content)}`);
  });
}
