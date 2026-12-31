// Stage 3: one history array per conversation ID.
export function createMapMemory() {
  const conversations = new Map();

  return {
    mode: "map",

    // Unseen IDs simply have an empty history; nothing is created until a turn succeeds.
    getHistory(conversationId) {
      return [...(conversations.get(conversationId) ?? [])];
    },

    // Store a new array (never mutate the old one): previous turns + user + assistant.
    saveTurn(conversationId, userContent, assistantContent) {
      const previous = conversations.get(conversationId) ?? [];
      conversations.set(conversationId, [
        ...previous,
        Object.freeze({ role: "user", content: userContent }),
        Object.freeze({ role: "assistant", content: assistantContent }),
      ]);
    },

    // Removes one conversation only; returns true if it existed.
    clear(conversationId) {
      return conversations.delete(conversationId);
    },

    has(conversationId) {
      return conversations.has(conversationId);
    },

    size() {
      return conversations.size;
    },
  };
}
