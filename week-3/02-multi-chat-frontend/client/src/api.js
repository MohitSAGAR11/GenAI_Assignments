async function request(url, options) {
  try {
    return await fetch(url, options);
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }
}

// Sends one prompt for one conversation. Throws an Error with a readable message on any failure.
export async function sendChatMessage(conversationId, prompt) {
  const response = await request("/api/tutor/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conversationId, prompt }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }
  if (data?.conversationId !== conversationId || typeof data?.response !== "string") {
    throw new Error("The server returned an unexpected response.");
  }
  return data.response;
}

export async function deleteServerConversation(conversationId) {
  const response = await request(`/api/tutor/conversations/${encodeURIComponent(conversationId)}`, { method: "DELETE" });
  if (!response.ok && response.status !== 204) {
    throw new Error(`Could not clear server history (status ${response.status}).`);
  }
}
