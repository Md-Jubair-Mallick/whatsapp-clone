import { Server, Socket } from "socket.io";
import { prisma } from "../lib/prisma";

export function registerChatHandlers(io: Server, socket: Socket) {
  socket.on("join_conversations", (conversationIds: string[]) => {
    if (Array.isArray(conversationIds)) {
      conversationIds.forEach((id) => socket.join(id));
    }
  });

  socket.on("send_message", async (data) => {
    const { conversationId, senderId, content, mediaUrl, mediaType, replyToId } = data;

    try {
      const newMessage = await prisma.message.create({
        data: {
          conversationId,
          senderId,
          content,
          mediaUrl,
          mediaType,
          replyToId: replyToId || null,
          status: "SENT",
        },
        include: {
          sender: { select: { id: true, username: true, avatarUrl: true } },
          replyTo: {
            select: {
              id: true,
              content: true,
              mediaType: true,
              isDeleted: true,
              sender: { select: { id: true, username: true } },
            },
          },
        },
      });

      await prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      io.to(conversationId).emit("receive_message", newMessage);
    } catch (error) {
      console.error("Error saving message:", error);
    }
  });

  // Toggle Emoji Reaction
  socket.on("react_message", async ({ messageId, conversationId, userId, emoji }) => {
    try {
      const msg = await prisma.message.findUnique({ where: { id: messageId } });
      if (!msg || msg.isDeleted) return;

            const currentReactions = Array.isArray(msg.reactions)
        ? (msg.reactions as { userId: string; emoji: string }[])
        : [];

      const existingReaction = currentReactions.find((r) => r.userId === userId);
      const otherReactions = currentReactions.filter((r) => r.userId !== userId);

      const updatedReactions =
        existingReaction?.emoji === emoji
          ? otherReactions // Toggle off if same emoji clicked
          : [...otherReactions, { userId, emoji }]; // Add or replace reaction


      await prisma.message.update({
        where: { id: messageId },
        data: { reactions: updatedReactions },
      });

      io.to(conversationId).emit("message_reacted", {
        messageId,
        reactions: updatedReactions,
      });
    } catch (error) {
      console.error("Error reacting to message:", error);
    }
  });

  // Delete for Everyone
  socket.on("delete_message", async ({ messageId, conversationId, userId }) => {
    try {
      const msg = await prisma.message.findUnique({ where: { id: messageId } });
      if (!msg || msg.senderId !== userId) return;

      await prisma.message.update({
        where: { id: messageId },
        data: {
          isDeleted: true,
          content: null,
          mediaUrl: null,
          mediaType: null,
          reactions: [],
        },
      });

      io.to(conversationId).emit("message_deleted", { messageId });
    } catch (error) {
      console.error("Error deleting message:", error);
    }
  });

    // Delete for Me Only (works on both sent and received messages)
  socket.on("delete_message_for_me", async ({ messageId, userId }) => {
    try {
      const msg = await prisma.message.findUnique({ where: { id: messageId } });
      if (!msg) return;

      const updatedDeletedFor = Array.from(new Set([...msg.deletedFor, userId]));

      await prisma.message.update({
        where: { id: messageId },
        data: { deletedFor: updatedDeletedFor },
      });

      // Emit back only to the requesting user's socket
      socket.emit("message_deleted_for_me", { messageId });
    } catch (error) {
      console.error("Error deleting message for user:", error);
    }
  });

  socket.on("mark_messages_read", async ({ conversationId, readerId }) => {
    try {
      await prisma.message.updateMany({
        where: {
          conversationId,
          senderId: { not: readerId },
          status: { not: "READ" },
        },
        data: { status: "READ" },
      });

      io.to(conversationId).emit("messages_read", { conversationId, readerId });
    } catch (error) {
      console.error("Error marking messages read:", error);
    }
  });

  socket.on("typing", ({ conversationId, userId }) => {
    socket.to(conversationId).emit("user_typing", { conversationId, userId });
  });

  socket.on("stop_typing", ({ conversationId, userId }) => {
    socket.to(conversationId).emit("user_stop_typing", { conversationId, userId });
  });
}
