import express from "express";
import { errorHandler, notFoundRoute } from "./middleware/errorHandler.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import tutorRoutes from "./routes/tutorRoutes.js";

export function createApp({ llm }) {
  const app = express();
  app.locals.llm = llm;

  app.use(express.json({ limit: "20kb" }));
  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api/tutor", tutorRoutes);
  app.use("/api/conversations", conversationRoutes);

  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
}
