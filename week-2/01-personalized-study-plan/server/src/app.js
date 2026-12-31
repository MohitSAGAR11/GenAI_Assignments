import express from "express";
import { errorHandler, notFoundRoute } from "./middleware/errorHandler.js";
import goalRoutes from "./routes/goalRoutes.js";
import planRoutes from "./routes/planRoutes.js";

// The LLM service is injected so tests can pass a fake model.
export function createApp({ llm }) {
  const app = express();
  app.locals.llm = llm;

  app.use(express.json({ limit: "200kb" }));

  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api/goals", goalRoutes);
  app.use("/api/plans", planRoutes);

  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
}
