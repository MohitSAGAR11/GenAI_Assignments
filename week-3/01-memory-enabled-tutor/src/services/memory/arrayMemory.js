// Stage 2: ONE array for the whole server process. conversationId is ignored on purpose.
// Every user's messages end up in the same history, which demonstrates why a global array is unsafe.
export function createArrayMemory() {
  let sharedHistory = [];

  return {
    mode: "array",
    getHistory() {
      return [...sharedHistory];
    },
    saveTurn(_conversationId, userContent, assistantContent) {
      sharedHistory = [
        ...sharedHistory,
        Object.freeze({ role: "user", content: userContent }),
        Object.freeze({ role: "assistant", content: assistantContent }),
      ];
    },
    clear() {
      sharedHistory = []; // clearing "one" chat wipes everyone's
      return true;
    },
  };
}
