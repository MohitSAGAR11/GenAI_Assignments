import { Router } from "express";
import { getConversationMessages, listAllConversations } from "../controllers/conversationController.js";

const router = Router();
router.get("/", listAllConversations);
router.get("/:id/messages", getConversationMessages);
export default router;
