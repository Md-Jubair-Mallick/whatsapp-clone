import { Conversation, Message } from "@/types/chat";
import { apiRequest } from "./api";

export function fetchUserConversationsApi(userId: string) {
  return apiRequest<Conversation[]>(`/api/conversations/user/${userId}`);
}

export function createDirectChatApi(currentUserId: string, targetUserId: string) {
  return apiRequest<Conversation>("/api/conversations/direct", {
    method: "POST",
    body: JSON.stringify({ currentUserId, targetUserId }),
  });
}

export function createGroupChatApi(payload: {
  creatorId: string;
  groupName: string;
  memberIds: string[];
}) {
  return apiRequest<Conversation>("/api/conversations/group", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchMessagesApi(conversationId: string, userId?: string, signal?: AbortSignal) {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  return apiRequest<Message[]>(`/api/conversations/${conversationId}/messages${query}`, {
    ...(signal ? { signal } : {}),
  });
}
