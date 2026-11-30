"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerChatHandlers = registerChatHandlers;
const prisma_1 = require("../lib/prisma");
const socketEvents_1 = require("../config/socketEvents");
const push_service_1 = require("../services/push.service");
function formatPushBody(content, mediaType) {
    if (content?.trim())
        return content.trim();
    if (mediaType === "audio")
        return "🎤 Voice message";
    if (mediaType === "video")
        return "🎥 Video";
    if (mediaType === "image")
        return "📷 Photo";
    return "📎 Sent an attachment";
}
function registerChatHandlers(io, socket) {
    socket.on(socketEvents_1.SOCKET_EVENTS.JOIN_CONVERSATIONS, (conversationIds) => {
        if (Array.isArray(conversationIds)) {
            conversationIds.forEach((id) => socket.join(id));
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.SEND_MESSAGE, async (data) => {
        const { conversationId, senderId, content, mediaUrl, mediaType, replyToId } = data;
        try {
            const newMessage = await prisma_1.prisma.message.create({
                data: {
                    conversationId,
                    senderId,
                    content: content ?? null,
                    mediaUrl: mediaUrl ?? null,
                    mediaType: mediaType ?? null,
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
            const conversation = await prisma_1.prisma.conversation.update({
                where: { id: conversationId },
                data: { updatedAt: new Date() },
                include: { participants: { select: { userId: true } } },
            });
            io.to(conversationId).emit(socketEvents_1.SOCKET_EVENTS.RECEIVE_MESSAGE, newMessage);
            // Send background Web Push to all other participants in this conversation
            const pushTitle = conversation.isGroup
                ? `${newMessage.sender.username} (${conversation.groupName || "Group"})`
                : newMessage.sender.username;
            const pushPayload = {
                title: pushTitle,
                body: formatPushBody(content, mediaType),
                ...(newMessage.sender.avatarUrl ? { icon: newMessage.sender.avatarUrl } : {}),
                url: "/",
            };
            const recipientIds = conversation.participants
                .map((p) => p.userId)
                .filter((id) => id !== senderId);
            await Promise.all(recipientIds.map((id) => (0, push_service_1.sendPushToUser)(id, pushPayload)));
        }
        catch (error) {
            console.error("Error saving message:", error);
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.REACT_MESSAGE, async ({ messageId, conversationId, userId, emoji }) => {
        try {
            const msg = await prisma_1.prisma.message.findUnique({ where: { id: messageId } });
            if (!msg || msg.isDeleted)
                return;
            const currentReactions = Array.isArray(msg.reactions)
                ? msg.reactions
                : [];
            const existingReaction = currentReactions.find((r) => r.userId === userId);
            const otherReactions = currentReactions.filter((r) => r.userId !== userId);
            const updatedReactions = existingReaction?.emoji === emoji
                ? otherReactions
                : [...otherReactions, { userId, emoji }];
            await prisma_1.prisma.message.update({
                where: { id: messageId },
                data: { reactions: updatedReactions },
            });
            io.to(conversationId).emit(socketEvents_1.SOCKET_EVENTS.MESSAGE_REACTED, {
                messageId,
                reactions: updatedReactions,
            });
        }
        catch (error) {
            console.error("Error reacting to message:", error);
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.DELETE_MESSAGE, async ({ messageId, conversationId, userId }) => {
        try {
            const msg = await prisma_1.prisma.message.findUnique({ where: { id: messageId } });
            if (!msg || msg.senderId !== userId)
                return;
            await prisma_1.prisma.message.update({
                where: { id: messageId },
                data: {
                    isDeleted: true,
                    content: null,
                    mediaUrl: null,
                    mediaType: null,
                    reactions: [],
                },
            });
            io.to(conversationId).emit(socketEvents_1.SOCKET_EVENTS.MESSAGE_DELETED, { messageId });
        }
        catch (error) {
            console.error("Error deleting message:", error);
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.DELETE_MESSAGE_FOR_ME, async ({ messageId, userId }) => {
        try {
            const msg = await prisma_1.prisma.message.findUnique({ where: { id: messageId } });
            if (!msg)
                return;
            const updatedDeletedFor = Array.from(new Set([...msg.deletedFor, userId]));
            await prisma_1.prisma.message.update({
                where: { id: messageId },
                data: { deletedFor: updatedDeletedFor },
            });
            socket.emit(socketEvents_1.SOCKET_EVENTS.MESSAGE_DELETED_FOR_ME, { messageId });
        }
        catch (error) {
            console.error("Error deleting message for user:", error);
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.MARK_MESSAGES_READ, async ({ conversationId, readerId }) => {
        try {
            await prisma_1.prisma.message.updateMany({
                where: {
                    conversationId,
                    senderId: { not: readerId },
                    status: { not: "READ" },
                },
                data: { status: "READ" },
            });
            io.to(conversationId).emit(socketEvents_1.SOCKET_EVENTS.MESSAGES_READ, { conversationId, readerId });
        }
        catch (error) {
            console.error("Error marking messages read:", error);
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.TYPING, ({ conversationId, userId }) => {
        socket.to(conversationId).emit(socketEvents_1.SOCKET_EVENTS.USER_TYPING, { conversationId, userId });
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.STOP_TYPING, ({ conversationId, userId }) => {
        socket.to(conversationId).emit(socketEvents_1.SOCKET_EVENTS.USER_STOP_TYPING, { conversationId, userId });
    });
}
//# sourceMappingURL=chat.handlers.js.map