import { Conversation, Message } from "@/types/chat";

export function formatTime(isoDate: string) {
  return new Date(isoDate).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return `${mins}:${rem.toString().padStart(2, "0")}`;
}

export function getFallbackAvatar(name: string) {
  return `https://ui-avatars.com{encodeURIComponent(
    name || "User"
  )}&background=00a884&color=fff`;
}

export function formatLastMessagePreview(msg?: Message) {
  if (!msg) return "Tap to start chatting";
  if (msg.isDeleted) return "🚫 This message was deleted";
  if (msg.mediaType === "call") return `📞 ${msg.content || "Call"}`;
  if (msg.content) return msg.content;
  if (msg.mediaType === "audio") return "🎤 Voice message";
  if (msg.mediaType === "video") return "🎥 Video";
  if (msg.mediaType === "image") return "📷 Photo";
  return "📎 Attachment";
}

export function getConversationDisplay(conv: Conversation, currentUserId?: string) {
  const partner = conv.participants?.find((p) => p.userId !== currentUserId)?.user;
  const title = conv.isGroup ? conv.groupName || "Group Chat" : partner?.username || "User";
  const avatar = conv.isGroup
    ? conv.groupAvatar || getFallbackAvatar(title)
    : partner?.avatarUrl || getFallbackAvatar(title);

  return { partner, title, avatar, lastMsg: conv.messages?.at(0) };
}
