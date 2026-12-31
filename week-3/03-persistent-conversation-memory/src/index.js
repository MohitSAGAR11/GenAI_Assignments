import "dotenv/config";
import { createApp } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { createChatModel } from "./config/llm.js";
import { createLlmService } from "./services/llmService.js";

async function main() {
  await connectDatabase(process.env.MONGODB_URI);
  const app = createApp({ llm: createLlmService(createChatModel()) });
  const port = Number(process.env.PORT) || 5013;
  app.listen(port, (error) => {
    // Express 5 also calls this callback when listening fails, e.g. the port is already in use.
    if (error) {
      console.error("Failed to start server:", error.message);
      process.exit(1);
    }
    console.log(`Tutor API on http://localhost:${port} (MongoDB memory)`);
  });
}

main().catch((error) => {
  console.error("Failed to start server:", error.message);
  process.exit(1);
});
