"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upsertUser = upsertUser;
exports.searchUsers = searchUsers;
const prisma_1 = require("../lib/prisma");
async function upsertUser({ clerkId, email, username, avatarUrl }) {
    const emailPrefix = email.includes("@") ? email.substring(0, email.indexOf("@")) : email;
    const resolvedUsername = typeof username === "string" && username.trim() ? username.trim() : emailPrefix;
    const resolvedAvatar = avatarUrl ?? null;
    return prisma_1.prisma.user.upsert({
        where: { clerkId },
        update: {
            email,
            username: resolvedUsername,
            avatarUrl: resolvedAvatar,
            isOnline: true,
        },
        create: {
            clerkId,
            email,
            username: resolvedUsername,
            avatarUrl: resolvedAvatar,
            isOnline: true,
        },
    });
}
async function searchUsers(query, currentUserId) {
    return prisma_1.prisma.user.findMany({
        where: {
            AND: [
                currentUserId ? { id: { not: currentUserId } } : {},
                {
                    OR: [
                        { username: { contains: query, mode: "insensitive" } },
                        { email: { contains: query, mode: "insensitive" } },
                    ],
                },
            ],
        },
        select: {
            id: true,
            username: true,
            email: true,
            avatarUrl: true,
            about: true,
            isOnline: true,
        },
        take: 20,
    });
}
//# sourceMappingURL=user.service.js.map