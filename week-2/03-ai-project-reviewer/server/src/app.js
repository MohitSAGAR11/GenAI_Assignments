import express from "express";
import { errorHandler, notFoundRoute } from "./middleware/errorHandler.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import rubricRoutes from "./routes/rubricRoutes.js";
import submissionRoutes from "./routes/submissionRoutes.js";

export function createApp({ llm }) {
  const app = express();
  app.locals.llm = llm;

  app.use(express.json({ limit: "100kb" }));
  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api/rubrics", rubricRoutes);
  app.use("/api/submissions", submissionRoutes);
  app.use("/api/reviews", reviewRoutes);

  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
}
