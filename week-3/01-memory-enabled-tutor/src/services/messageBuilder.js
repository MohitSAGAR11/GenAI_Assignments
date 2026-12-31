// Builds the model input in chronological order, using plain { role, content } objects.
// The current prompt is appended exactly once, after the stored history.
export function buildModelMessages({ systemPrompt, history, prompt }) {
  return [
    { role: "system", content: systemPrompt },
    ...history.map(({ role, content }) => ({ role, content })),
    { role: "user", content: prompt },
  ];
}
