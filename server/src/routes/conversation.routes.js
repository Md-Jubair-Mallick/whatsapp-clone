"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const conversation_controller_1 = require("../controllers/conversation.controller");
const router = (0, express_1.Router)();
router.get("/user/:userId", conversation_controller_1.getUserConversationsController);
router.post("/direct", conversation_controller_1.createDirectChatController);
router.post("/group", conversation_controller_1.createGroupChatController);
router.get("/:conversationId/messages", conversation_controller_1.getConversationMessagesController);
exports.default = router;
//# sourceMappingURL=conversation.routes.js.map