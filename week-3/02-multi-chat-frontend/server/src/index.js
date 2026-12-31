import "dotenv/config";
import { createApp } from "./app.js";
import { createChatModel } from "./config/llm.js";
import { createLlmService } from "./services/llmService.js";
import { createMemoryService } from "./services/memoryService.js";

try {
  const app = createApp({ llm: createLlmService(createChatModel()), memory: createMemoryService() });
  const port = Number(process.env.PORT) || 5012;
  // Express 5 also calls this callback when listening fails, e.g. the port is already in use.
  app.listen(port, (error) => {
    if (error) {
      console.error("Failed to start server:", error.message);
      process.exit(1);
    }
    console.log(`Tutor API on http://localhost:${port}`);
  });
} catch (error) {
  console.error("Failed to start server:", error.message);
  process.exit(1);
}
