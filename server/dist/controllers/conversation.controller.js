"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserConversationsController = getUserConversationsController;
exports.createDirectChatController = createDirectChatController;
exports.createGroupChatController = createGroupChatController;
exports.getConversationMessagesController = getConversationMessagesController;
const conversation_service_1 = require("../services/conversation.service");
async function getUserConversationsController(req, res) {
    const userId = req.params.userId;
    try {
        const conversations = await (0, conversation_service_1.findUserConversations)(userId);
        return res.status(200).json(conversations);
    }
    catch (error) {
        console.error("Error fetching user conversations:", error);
        return res.status(500).json({ error: "Failed to fetch conversations" });
    }
}
async function createDirectChatController(req, res) {
    const { currentUserId, targetUserId } = req.body;
    if (!currentUserId || !targetUserId) {
        return res.status(400).json({ error: "currentUserId and targetUserId are required" });
    }
    try {
        const conversation = await (0, conversation_service_1.findOrCreateDirectChat)(currentUserId, targetUserId);
        return res.status(200).json(conversation);
    }
    catch (error) {
        console.error("Error creating direct chat:", error);
        return res.status(500).json({ error: "Failed to create direct chat" });
    }
}
async function createGroupChatController(req, res) {
    const { creatorId, groupName, memberIds, groupAvatar } = req.body;
    if (!creatorId || !groupName?.trim() || !Array.isArray(memberIds) || memberIds.length === 0) {
        return res.status(400).json({ error: "creatorId, groupName, and memberIds are required" });
    }
    try {
        const group = await (0, conversation_service_1.createGroupChat)(creatorId, groupName.trim(), memberIds, groupAvatar);
        return res.status(201).json(group);
    }
    catch (error) {
        console.error("Error creating group chat:", error);
        return res.status(500).json({ error: "Failed to create group chat" });
    }
}
async function getConversationMessagesController(req, res) {
    const conversationId = req.params.conversationId;
    const userId = req.query.userId;
    try {
        const messages = await (0, conversation_service_1.findConversationMessages)(conversationId, userId);
        return res.status(200).json(messages);
    }
    catch (error) {
        console.error("Error fetching messages:", error);
        return res.status(500).json({ error: "Failed to fetch messages" });
    }
}
//# sourceMappingURL=conversation.controller.js.map