import { Server, Socket } from "socket.io";
import { prisma } from "../lib/prisma";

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

  socket.on("call_user", ({ toUserId, fromUser, offer, conversationId, isVideo }) => {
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
      io.to(targetSocketId).emit("incoming_call", {
        fromUser,
        offer,
        conversationId,
        isVideo: Boolean(isVideo),
      });
    }
  });

  socket.on("answer_call", ({ toUserId, answer }) => {
    if (currentUserId) {
      const key = getSessionKey(currentUserId, toUserId);
      const session = activeCalls.get(key);
      if (session) session.connectedAt = Date.now();
    }

    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("call_answered", { answer });
    }
  });

  socket.on("switch_call_mode", ({ toUserId, isVideo }) => {
    if (currentUserId) {
      const key = getSessionKey(currentUserId, toUserId);
      const session = activeCalls.get(key);
      if (session && isVideo) session.isVideo = true;
    }

    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("call_mode_switched", {
        isVideo: Boolean(isVideo),
      });
    }
  });

  socket.on("renegotiate_call", ({ toUserId, offer, isVideo }) => {
    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("renegotiate_offer", {
        offer,
        isVideo: Boolean(isVideo),
      });
    }
  });

  socket.on("renegotiate_answer", ({ toUserId, answer }) => {
    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("renegotiate_answer", { answer });
    }
  });

  socket.on("ice_candidate", ({ toUserId, candidate }) => {
    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("ice_candidate", { candidate });
    }
  });

  socket.on("end_call", async ({ toUserId }) => {
    const targetSocketId = onlineUsers.get(toUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("call_ended");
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

      io.to(session.conversationId).emit("receive_message", callMsg);
    } catch (error) {
      console.error("Failed to save call log message:", error);
    }
  });
}
