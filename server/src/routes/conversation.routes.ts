import { Router } from "express";
import {
  createDirectChatController,
  createGroupChatController,
  getConversationMessagesController,
  getUserConversationsController,
} from "../controllers/conversation.controller";

const router = Router();

router.get("/user/:userId", getUserConversationsController);
router.post("/direct", createDirectChatController);
router.post("/group", createGroupChatController);
router.get("/:conversationId/messages", getConversationMessagesController);

export default router;
