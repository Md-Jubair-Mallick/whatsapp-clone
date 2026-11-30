import { Server } from "socket.io";
import { prisma } from "../lib/prisma";
import { registerChatHandlers } from "./chat.handlers";
import { registerCallHandlers } from "./call.handlers";

const onlineUsers = new Map<string, string>();

export function initializeSocket(io: Server) {
  io.on("connection", (socket) => {
    const userId = socket.handshake.query.userId as string;

    if (userId) {
      onlineUsers.set(userId, socket.id);
      io.emit("user_status", { userId, isOnline: true });
    }

    registerChatHandlers(io, socket);
    registerCallHandlers(io, socket, onlineUsers);

    socket.on("disconnect", async () => {
      if (userId) {
        onlineUsers.delete(userId);
        await prisma.user
          .update({
            where: { id: userId },
            data: { isOnline: false, lastSeen: new Date() },
          })
          .catch(() => {});
        io.emit("user_status", { userId, isOnline: false, lastSeen: new Date() });
      }
    });
  });
}

