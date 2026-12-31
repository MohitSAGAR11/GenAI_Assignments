import { createArrayMemory } from "./arrayMemory.js";
import { createMapMemory } from "./mapMemory.js";
import { createStatelessMemory } from "./statelessMemory.js";

const FACTORIES = {
  stateless: createStatelessMemory,
  array: createArrayMemory,
  map: createMapMemory,
};

export function createMemoryStore(mode = "map") {
  const factory = FACTORIES[mode];
  if (!factory) {
    throw new Error(`MEMORY_MODE must be one of: ${Object.keys(FACTORIES).join(", ")}. Got "${mode}".`);
  }
  return factory();
}
