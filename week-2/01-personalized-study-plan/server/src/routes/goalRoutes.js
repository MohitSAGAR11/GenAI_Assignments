import { Router } from "express";
import { createGoal, listGoals, updateGoal } from "../controllers/goalController.js";

const router = Router();

router.get("/", listGoals);
router.post("/", createGoal);
router.put("/:id", updateGoal);

export default router;
