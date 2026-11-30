import { prisma } from "../lib/prisma";
import { MemberRole } from "@prisma/client";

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

export async function findUserConversations(userId: string) {
  const conversations = await prisma.conversation.findMany({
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

export async function findOrCreateDirectChat(currentUserId: string, targetUserId: string) {
  const existing = await prisma.conversation.findFirst({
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

  if (existing) return existing;

  return prisma.conversation.create({
    data: {
      isGroup: false,
      participants: {
  create: [
    { userId: currentUserId, role: MemberRole.MEMBER },
    { userId: targetUserId, role: MemberRole.MEMBER },
  ],
},
    },
    include: {
      ...participantInclude,
      messages: true,
    },
  });
}

export async function createGroupChat(
  creatorId: string,
  groupName: string,
  memberIds: string[],
  groupAvatar?: string
) {
  const uniqueMembers = Array.from(new Set(memberIds)).filter((id) => id !== creatorId);

  return prisma.conversation.create({
    data: {
      isGroup: true,
      groupName,
      groupAvatar: groupAvatar ?? null,
      participants: {
        create: [
          { userId: creatorId, role: MemberRole.ADMIN },
          ...uniqueMembers.map((id) => ({ userId: id, role: MemberRole.MEMBER })),
        ],
      },
    },
    include: {
      ...participantInclude,
      messages: true,
    },
  });
}


export async function findConversationMessages(conversationId: string, userId?: string) {
  return prisma.message.findMany({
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
