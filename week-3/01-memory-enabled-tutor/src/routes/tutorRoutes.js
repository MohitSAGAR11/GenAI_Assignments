import { Router } from "express";
import { chat, clearConversation } from "../controllers/tutorController.js";

const router = Router();

router.post("/chat", chat);
router.delete("/conversations/:id", clearConversation);

export default router;
