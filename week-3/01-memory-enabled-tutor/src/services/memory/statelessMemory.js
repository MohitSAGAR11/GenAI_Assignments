// Stage 1: remembers nothing. The model only ever sees system + current prompt.
export function createStatelessMemory() {
  return {
    mode: "stateless",
    getHistory() {
      return [];
    },
    saveTurn() {
      // intentionally does nothing
    },
    clear() {
      return false;
    },
  };
}
