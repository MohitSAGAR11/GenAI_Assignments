// conversationId → array of { role, content }. Lives in server RAM only.
export function createMemoryService() {
  const conversations = new Map();

  return {
    getHistory(conversationId) {
      return [...(conversations.get(conversationId) ?? [])];
    },
    saveTurn(conversationId, userContent, assistantContent) {
      const previous = conversations.get(conversationId) ?? [];
      conversations.set(conversationId, [
        ...previous,
        Object.freeze({ role: "user", content: userContent }),
        Object.freeze({ role: "assistant", content: assistantContent }),
      ]);
    },
    clear(conversationId) {
      return conversations.delete(conversationId);
    },
  };
}
