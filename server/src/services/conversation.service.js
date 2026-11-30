"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findUserConversations = findUserConversations;
exports.findOrCreateDirectChat = findOrCreateDirectChat;
exports.createGroupChat = createGroupChat;
exports.findConversationMessages = findConversationMessages;
const prisma_1 = require("../lib/prisma");
const client_1 = require("@prisma/client");
const participantInclude = {
    participants: {
        include: {
            user: {
                select: {
                    id: true,
                    username: true,
                    email: true,
                    avatarUrl: true,
                    about: true,
                    isOnline: true,
                    lastSeen: true,
                },
            },
        },
    },
};
async function findUserConversations(userId) {
    const conversations = await prisma_1.prisma.conversation.findMany({
        where: { participants: { some: { userId } } },
        include: {
            ...participantInclude,
            messages: {
                where: { NOT: { deletedFor: { has: userId } } },
                orderBy: { createdAt: "desc" },
                take: 1,
            },
            _count: {
                select: {
                    messages: {
                        where: {
                            senderId: { not: userId },
                            status: { not: "READ" },
                            NOT: { deletedFor: { has: userId } },
                        },
                    },
                },
            },
        },
        orderBy: { updatedAt: "desc" },
    });
    return conversations.map(({ _count, ...conv }) => ({
        ...conv,
        unreadCount: _count.messages,
    }));
}
async function findOrCreateDirectChat(currentUserId, targetUserId) {
    const existing = await prisma_1.prisma.conversation.findFirst({
        where: {
            isGroup: false,
            AND: [
                { participants: { some: { userId: currentUserId } } },
                { participants: { some: { userId: targetUserId } } },
            ],
        },
        include: {
            ...participantInclude,
            messages: { orderBy: { createdAt: "desc" }, take: 1 },
        },
    });
    if (existing)
        return existing;
    return prisma_1.prisma.conversation.create({
        data: {
            isGroup: false,
            participants: {
                create: [
                    { userId: currentUserId, role: client_1.MemberRole.MEMBER },
                    { userId: targetUserId, role: client_1.MemberRole.MEMBER },
                ],
            },
        },
        include: {
            ...participantInclude,
            messages: true,
        },
    });
}
async function createGroupChat(creatorId, groupName, memberIds, groupAvatar) {
    const uniqueMembers = Array.from(new Set(memberIds)).filter((id) => id !== creatorId);
    return prisma_1.prisma.conversation.create({
        data: {
            isGroup: true,
            groupName,
            groupAvatar: groupAvatar ?? null,
            participants: {
                create: [
                    { userId: creatorId, role: client_1.MemberRole.ADMIN },
                    ...uniqueMembers.map((id) => ({ userId: id, role: client_1.MemberRole.MEMBER })),
                ],
            },
        },
        include: {
            ...participantInclude,
            messages: true,
        },
    });
}
async function findConversationMessages(conversationId, userId) {
    return prisma_1.prisma.message.findMany({
        where: {
            conversationId,
            ...(userId ? { NOT: { deletedFor: { has: userId } } } : {}),
        },
        orderBy: { createdAt: "asc" },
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
}
//# sourceMappingURL=conversation.service.js.map