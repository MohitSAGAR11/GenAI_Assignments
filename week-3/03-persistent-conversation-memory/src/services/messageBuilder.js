// system → stored history (already chronological) → current prompt (exactly once)
export function buildModelMessages({ systemPrompt, history, prompt }) {
  return [
    { role: "system", content: systemPrompt },
    ...history.map(({ role, content }) => ({ role, content })),
    { role: "user", content: prompt },
  ];
}
