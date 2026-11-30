"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeSocket = initializeSocket;
const prisma_1 = require("../lib/prisma");
const chat_handlers_1 = require("./chat.handlers");
const call_handlers_1 = require("./call.handlers");
const onlineUsers = new Map();
function initializeSocket(io) {
    io.on("connection", (socket) => {
        const userId = socket.handshake.query.userId;
        if (userId) {
            onlineUsers.set(userId, socket.id);
            io.emit("user_status", { userId, isOnline: true });
        }
        (0, chat_handlers_1.registerChatHandlers)(io, socket);
        (0, call_handlers_1.registerCallHandlers)(io, socket, onlineUsers);
        socket.on("disconnect", async () => {
            if (userId) {
                onlineUsers.delete(userId);
                await prisma_1.prisma.user
                    .update({
                    where: { id: userId },
                    data: { isOnline: false, lastSeen: new Date() },
                })
                    .catch(() => { });
                io.emit("user_status", { userId, isOnline: false, lastSeen: new Date() });
            }
        });
    });
}
//# sourceMappingURL=index.js.map