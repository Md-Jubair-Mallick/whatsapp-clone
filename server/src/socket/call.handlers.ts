import { Server, Socket } from "socket.io";
import { prisma } from "../lib/prisma";
import { SOCKET_EVENTS } from "../config/socketEvents";
import { sendPushToUser } from "../services/push.service";

interface ActiveCallSession {
  conversationId: string;
  callerId: string;
  receiverId: string;
  isVideo: boolean;
  connectedAt: number | null;
}

const activeCalls = new Map<string, ActiveCallSession>();

function getSessionKey(userA: string, userB: string) {
  return [userA, userB].sort().join(":");
}

function formatCallDuration(ms: number) {
  const totalSec = Math.max(1, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function registerCallHandlers(
  io: Server,
  socket: Socket,
  onlineUsers: Map<string, string>
) {
  const currentUserId = socket.handshake.query.userId as string;

  socket.on(SOCKET_EVENTS.CALL_USER, async ({ toUserId, fromUser, offer, conversationId, isVideo }) => {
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
      io.to(targetSocketId).emit(SOCKET_EVENTS.INCOMING_CALL, {
        fromUser,
        offer,
        conversationId,
        isVideo: Boolean(isVideo),
      });
    }

    // Wake up recipient's phone/desktop via Web Push even if browser is closed
    await sendPushToUser(toUserId, {
      title: fromUser.username || "Incoming Call",
      body: isVideo ? "📹 Incoming video call..." : "📞 Incoming voice call...",
      ...(fromUser.avatarUrl ? { icon: fromUser.avatarUrl } : {}),
      url: "/",
    });
  });

  socket.on(SOCKET_EVENTS.ANSWER_CALL, ({ toUserId, answer }) => {
    if (currentUserId) {
      const key = getSessionKey(currentUserId, toUserId);
      const session = activeCalls.get(key);
      if (session) session.connectedAt = Date.now();
    }

    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit(SOCKET_EVENTS.CALL_ANSWERED, { answer });
    }
  });

  socket.on(SOCKET_EVENTS.SWITCH_CALL_MODE, ({ toUserId, isVideo }) => {
    if (currentUserId) {
      const key = getSessionKey(currentUserId, toUserId);
      const session = activeCalls.get(key);
      if (session && isVideo) session.isVideo = true;
    }

    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit(SOCKET_EVENTS.CALL_MODE_SWITCHED, {
        isVideo: Boolean(isVideo),
      });
    }
  });

  socket.on(SOCKET_EVENTS.RENEGOTIATE_CALL, ({ toUserId, offer, isVideo }) => {
    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit(SOCKET_EVENTS.RENEGOTIATE_OFFER, {
        offer,
        isVideo: Boolean(isVideo),
      });
    }
  });

  socket.on(SOCKET_EVENTS.RENEGOTIATE_ANSWER, ({ toUserId, answer }) => {
    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit(SOCKET_EVENTS.RENEGOTIATE_ANSWER, { answer });
    }
  });

  socket.on(SOCKET_EVENTS.ICE_CANDIDATE, ({ toUserId, candidate }) => {
    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit(SOCKET_EVENTS.ICE_CANDIDATE, { candidate });
    }
  });

  socket.on(SOCKET_EVENTS.END_CALL, async ({ toUserId }) => {
    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit(SOCKET_EVENTS.CALL_ENDED);
    }

    if (!currentUserId) return;
    const key = getSessionKey(currentUserId, toUserId);
    const session = activeCalls.get(key);
    if (!session) return;

    activeCalls.delete(key);

    const callLabel = session.isVideo ? "Video call" : "Voice call";
    const summaryText = session.connectedAt
      ? `${callLabel} · ${formatCallDuration(Date.now() - session.connectedAt)}`
      : `Missed ${callLabel.toLowerCase()}`;

    try {
      const callMsg = await prisma.message.create({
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

      await prisma.conversation.update({
        where: { id: session.conversationId },
        data: { updatedAt: new Date() },
      });

      io.to(session.conversationId).emit(SOCKET_EVENTS.RECEIVE_MESSAGE, callMsg);
    } catch (error) {
      console.error("Failed to save call log message:", error);
    }
  });
}
