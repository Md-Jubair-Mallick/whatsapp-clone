import { User } from "@/types/chat";
import { apiRequest } from "./api";

export function syncUserApi(payload: {
  clerkId: string;
  email: string;
  username: string;
  avatarUrl: string;
}) {
  return apiRequest<User>("/api/users/sync", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function searchUsersApi(query: string, currentUserId: string, signal?: AbortSignal) {
  const params = new URLSearchParams({ query, currentUserId });
  return apiRequest<User[]>(`/api/users/search?${params.toString()}`, {
    ...(signal ? { signal } : {}),
  });
}
