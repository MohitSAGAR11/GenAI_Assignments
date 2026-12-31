async function request(path, options) {
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error("Cannot reach the server.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
  return data;
}

export const fetchConversations = () => request("/api/conversations");
export const fetchMessages = (id) => request(`/api/conversations/${encodeURIComponent(id)}/messages`);
export const sendChat = (conversationId, prompt) =>
  request("/api/tutor/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conversationId, prompt }),
  });
