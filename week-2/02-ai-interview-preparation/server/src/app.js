import express from "express";
import { errorHandler, notFoundRoute } from "./middleware/errorHandler.js";
import practiceRoutes from "./routes/practiceRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";

export function createApp({ llm }) {
  const app = express();
  app.locals.llm = llm;

  app.use(express.json({ limit: "50kb" }));
  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api/profiles", profileRoutes);
  app.use("/api/practice", practiceRoutes);

  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
}
