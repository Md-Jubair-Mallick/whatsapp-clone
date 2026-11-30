"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerCallHandlers = registerCallHandlers;
const prisma_1 = require("../lib/prisma");
const socketEvents_1 = require("../config/socketEvents");
const push_service_1 = require("../services/push.service");
const activeCalls = new Map();
function getSessionKey(userA, userB) {
    return [userA, userB].sort().join(":");
}
function formatCallDuration(ms) {
    const totalSec = Math.max(1, Math.floor(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
}
function registerCallHandlers(io, socket, onlineUsers) {
    const currentUserId = socket.handshake.query.userId;
    socket.on(socketEvents_1.SOCKET_EVENTS.CALL_USER, async ({ toUserId, fromUser, offer, conversationId, isVideo }) => {
        const key = getSessionKey(fromUser.id, toUserId);
        activeCalls.set(key, {
            conversationId,
            callerId: fromUser.id,
            receiverId: toUserId,
            isVideo: Boolean(isVideo),
            connectedAt: null,
        });
        const targetSocketId = onlineUsers.get(toUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit(socketEvents_1.SOCKET_EVENTS.INCOMING_CALL, {
                fromUser,
                offer,
                conversationId,
                isVideo: Boolean(isVideo),
            });
        }
        // Wake up recipient's phone/desktop via Web Push even if browser is closed
        await (0, push_service_1.sendPushToUser)(toUserId, {
            title: fromUser.username || "Incoming Call",
            body: isVideo ? "📹 Incoming video call..." : "📞 Incoming voice call...",
            ...(fromUser.avatarUrl ? { icon: fromUser.avatarUrl } : {}),
            url: "/",
        });
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.ANSWER_CALL, ({ toUserId, answer }) => {
        if (currentUserId) {
            const key = getSessionKey(currentUserId, toUserId);
            const session = activeCalls.get(key);
            if (session)
                session.connectedAt = Date.now();
        }
        const targetSocketId = onlineUsers.get(toUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit(socketEvents_1.SOCKET_EVENTS.CALL_ANSWERED, { answer });
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.SWITCH_CALL_MODE, ({ toUserId, isVideo }) => {
        if (currentUserId) {
            const key = getSessionKey(currentUserId, toUserId);
            const session = activeCalls.get(key);
            if (session && isVideo)
                session.isVideo = true;
        }
        const targetSocketId = onlineUsers.get(toUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit(socketEvents_1.SOCKET_EVENTS.CALL_MODE_SWITCHED, {
                isVideo: Boolean(isVideo),
            });
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.RENEGOTIATE_CALL, ({ toUserId, offer, isVideo }) => {
        const targetSocketId = onlineUsers.get(toUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit(socketEvents_1.SOCKET_EVENTS.RENEGOTIATE_OFFER, {
                offer,
                isVideo: Boolean(isVideo),
            });
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.RENEGOTIATE_ANSWER, ({ toUserId, answer }) => {
        const targetSocketId = onlineUsers.get(toUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit(socketEvents_1.SOCKET_EVENTS.RENEGOTIATE_ANSWER, { answer });
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.ICE_CANDIDATE, ({ toUserId, candidate }) => {
        const targetSocketId = onlineUsers.get(toUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit(socketEvents_1.SOCKET_EVENTS.ICE_CANDIDATE, { candidate });
        }
    });
    socket.on(socketEvents_1.SOCKET_EVENTS.END_CALL, async ({ toUserId }) => {
        const targetSocketId = onlineUsers.get(toUserId);
        if (targetSocketId) {
            io.to(targetSocketId).emit(socketEvents_1.SOCKET_EVENTS.CALL_ENDED);
        }
        if (!currentUserId)
            return;
        const key = getSessionKey(currentUserId, toUserId);
        const session = activeCalls.get(key);
        if (!session)
            return;
        activeCalls.delete(key);
        const callLabel = session.isVideo ? "Video call" : "Voice call";
        const summaryText = session.connectedAt
            ? `${callLabel} · ${formatCallDuration(Date.now() - session.connectedAt)}`
            : `Missed ${callLabel.toLowerCase()}`;
        try {
            const callMsg = await prisma_1.prisma.message.create({
                data: {
                    conversationId: session.conversationId,
                    senderId: session.callerId,
                    content: summaryText,
                    mediaType: "call",
                    status: "READ",
                },
                include: {
                    sender: { select: { id: true, username: true, avatarUrl: true } },
                },
            });
            await prisma_1.prisma.conversation.update({
                where: { id: session.conversationId },
                data: { updatedAt: new Date() },
            });
            io.to(session.conversationId).emit(socketEvents_1.SOCKET_EVENTS.RECEIVE_MESSAGE, callMsg);
        }
        catch (error) {
            console.error("Failed to save call log message:", error);
        }
    });
}
//# sourceMappingURL=call.handlers.js.map