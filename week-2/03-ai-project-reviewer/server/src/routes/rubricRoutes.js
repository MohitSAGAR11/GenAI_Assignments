import { Router } from "express";
import { createRubric, listRubrics } from "../controllers/rubricController.js";

const router = Router();
router.post("/", createRubric);
router.get("/", listRubrics);
export default router;
