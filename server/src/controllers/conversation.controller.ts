import { Request, Response } from "express";
import {
  createGroupChat,
  findConversationMessages,
  findOrCreateDirectChat,
  findUserConversations,
} from "../services/conversation.service";

export async function getUserConversationsController(req: Request, res: Response) {
  const userId = req.params.userId as string;

  try {
    const conversations = await findUserConversations(userId);
    return res.status(200).json(conversations);
  } catch (error) {
    console.error("Error fetching user conversations:", error);
    return res.status(500).json({ error: "Failed to fetch conversations" });
  }
}

export async function createDirectChatController(req: Request, res: Response) {
  const { currentUserId, targetUserId } = req.body;

  if (!currentUserId || !targetUserId) {
    return res.status(400).json({ error: "currentUserId and targetUserId are required" });
  }

  try {
    const conversation = await findOrCreateDirectChat(currentUserId, targetUserId);
    return res.status(200).json(conversation);
  } catch (error) {
    console.error("Error creating direct chat:", error);
    return res.status(500).json({ error: "Failed to create direct chat" });
  }
}

export async function createGroupChatController(req: Request, res: Response) {
  const { creatorId, groupName, memberIds, groupAvatar } = req.body;

  if (!creatorId || !groupName?.trim() || !Array.isArray(memberIds) || memberIds.length === 0) {
    return res.status(400).json({ error: "creatorId, groupName, and memberIds are required" });
  }

  try {
    const group = await createGroupChat(creatorId, groupName.trim(), memberIds, groupAvatar);
    return res.status(201).json(group);
  } catch (error) {
    console.error("Error creating group chat:", error);
    return res.status(500).json({ error: "Failed to create group chat" });
  }
}

export async function getConversationMessagesController(req: Request, res: Response) {
  const conversationId = req.params.conversationId as string;
  const userId = req.query.userId as string | undefined;

  try {
    const messages = await findConversationMessages(conversationId, userId);
    return res.status(200).json(messages);
  } catch (error) {
    console.error("Error fetching messages:", error);
    return res.status(500).json({ error: "Failed to fetch messages" });
  }
}
