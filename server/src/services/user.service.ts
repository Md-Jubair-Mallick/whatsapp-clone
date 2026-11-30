import { prisma } from "../lib/prisma";

interface SyncUserInput {
  clerkId: string;
  email: string;
  username?: string;
  avatarUrl?: string;
}

export async function upsertUser({ clerkId, email, username, avatarUrl }: SyncUserInput) {
  const emailPrefix = email.includes("@") ? email.substring(0, email.indexOf("@")) : email;
  const resolvedUsername =
    typeof username === "string" && username.trim() ? username.trim() : emailPrefix;
  const resolvedAvatar = avatarUrl ?? null;

  return prisma.user.upsert({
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

export async function searchUsers(query: string, currentUserId?: string) {
  return prisma.user.findMany({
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
