import express from "express";
import { errorHandler, notFoundRoute } from "./middleware/errorHandler.js";
import tutorRoutes from "./routes/tutorRoutes.js";

export function createApp({ llm, memory }) {
  const app = express();
  app.locals.llm = llm;
  app.locals.memory = memory;

  app.use(express.json({ limit: "20kb" }));
  app.get("/api/health", (req, res) => res.json({ status: "ok", memoryMode: memory.mode }));
  app.use("/api/tutor", tutorRoutes);

  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
}
