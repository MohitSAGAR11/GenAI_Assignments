import "dotenv/config";
import { createApp } from "./app.js";
import { createChatModel } from "./config/llm.js";
import { createLlmService } from "./services/llmService.js";
import { createMemoryStore } from "./services/memory/index.js";

function exitWithError(error) {
  console.error("Failed to start server:", error.message);
  process.exit(1);
}

try {
  const memory = createMemoryStore(process.env.MEMORY_MODE || "map");
  const llm = createLlmService(createChatModel());
  const app = createApp({ llm, memory });
  const port = Number(process.env.PORT) || 5011;
  // Express 5 also calls this callback when listening fails (e.g. the port is in use).
  app.listen(port, (error) => {
    if (error) return exitWithError(error);
    console.log(`Tutor API on http://localhost:${port} (memory: ${memory.mode})`);
  });
} catch (error) {
  exitWithError(error);
}
