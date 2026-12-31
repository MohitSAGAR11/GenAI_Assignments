import "dotenv/config";
import { createApp } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { createChatModel } from "./config/llm.js";
import { createLlmService } from "./services/llmService.js";

async function main() {
  await connectDatabase(process.env.MONGODB_URI);
  const llm = createLlmService(createChatModel());
  const app = createApp({ llm });

  const port = Number(process.env.PORT) || 5001;
  // Express 5 also calls this callback when listening fails (for example, the port is already in use).
  app.listen(port, (error) => {
    if (error) {
      console.error("Failed to start server:", error.message);
      process.exit(1);
    }
    console.log(`API listening on http://localhost:${port}`);
  });
}

main().catch((error) => {
  console.error("Failed to start server:", error.message);
  process.exit(1);
});
