export interface User {
  id: string;
  clerkId: string;
  email: string;
  username: string;
  avatarUrl?: string;
  about?: string;
  isOnline: boolean;
  lastSeen: string;
}

export interface Participant {
  userId: string;
  role: "ADMIN" | "MEMBER";
  user: User;
}
export interface Conversation {
  id: string;
  isGroup: boolean;
  groupName?: string | null;
  groupAvatar?: string | null;
  updatedAt: string;
  participants: Participant[];
  messages: Message[];
  unreadCount?: number;
}

export interface MessageReaction {
  userId: string;
  emoji: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  sender: { id: string; username: string; avatarUrl?: string };
  content?: string | null;
  mediaUrl?: string | null;
  mediaType?: "image" | "video" | "audio" | "file" | "call" | null;
  status: "SENT" | "DELIVERED" | "READ";
  isDeleted?: boolean;
  reactions?: MessageReaction[];
  replyTo?: {
    id: string;
    content?: string | null;
    mediaType?: string | null;
    isDeleted?: boolean;
    sender: { id: string; username: string };
  } | null;
  createdAt: string;
}
