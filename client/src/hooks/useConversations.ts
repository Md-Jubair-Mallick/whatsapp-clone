"use client";

import { useCallback, useEffect, useState } from "react";
import { useSocket } from "@/context/SocketContext";
import { Conversation, Message } from "@/types/chat";
import { fetchUserConversationsApi } from "@/services/conversation.service";
import { SOCKET_EVENTS } from "@/config/socketEvents";
import { soundManager } from "@/lib/sounds";
import { notifyIncomingMessage, requestNotificationPermission } from "@/lib/notifications";
import { getConversationDisplay } from "@/lib/formatters";

export function useConversations() {
  const { socket, dbUser } = useSocket();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeChat, setActiveChat] = useState<Conversation | null>(null);

  // 1. Fetch conversations & join Socket.io rooms
  useEffect(() => {
    if (!dbUser?.id) return;

    const load = async () => {
      try {
        const data = await fetchUserConversationsApi(dbUser.id);
        if (!Array.isArray(data)) {
          setConversations([]);
          return;
        }

        setConversations(data);
        if (socket && data.length > 0) {
          socket.emit(
            SOCKET_EVENTS.JOIN_CONVERSATIONS,
            data.map((c: Conversation) => c.id)
          );
        }
      } catch (err) {
        console.warn("Failed to load conversations:", err);
        setConversations([]);
      }
    };

    load();
  }, [dbUser?.id, socket]);

  // 2. Select active chat & clear unread badge
  const selectChat = useCallback((chat: Conversation | null) => {
    setActiveChat(chat);
    if (!chat) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === chat.id ? { ...c, unreadCount: 0 } : c))
    );
  }, []);

  // 3. Live updates for incoming messages, read receipts, and online status
  useEffect(() => {
    if (!socket) return;

    const onReceiveMessage = (msg: Message) => {

      const isIncoming = msg.senderId !== dbUser?.id;
      const isTabHidden = typeof document !== "undefined" && document.hidden;
      const isDifferentChat = activeChat?.id !== msg.conversationId;

      if (isIncoming && msg.mediaType !== "call") {
        soundManager.playMessagePop();

        if (isTabHidden || isDifferentChat) {
          const targetConv = conversations.find((c) => c.id === msg.conversationId);
          const meta = targetConv
            ? getConversationDisplay(targetConv, dbUser?.id)
            : { title: msg.sender?.username || "New Message", avatar: msg.sender?.avatarUrl || "" };

          notifyIncomingMessage(msg, meta.title, meta.avatar, () => {
            if (targetConv) selectChat(targetConv);
          });
        }
      }

      setConversations((prev) =>
        prev
          .map((conv) => {
            if (conv.id !== msg.conversationId) return conv;
            const isIncoming = msg.senderId !== dbUser?.id;
            const isOpen = activeChat?.id === conv.id;
            return {
              ...conv,
              messages: [msg],
              updatedAt: msg.createdAt,
              unreadCount: isIncoming && !isOpen ? (conv.unreadCount || 0) + 1 : 0,
            };
          })
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      );
    };

    const onMessagesRead = ({
      conversationId,
      readerId,
    }: {
      conversationId: string;
      readerId: string;
    }) => {
      if (readerId === dbUser?.id) {
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
          )
        );
      }
    };

    const onUserStatus = ({ userId, isOnline }: { userId: string; isOnline: boolean }) => {
      setConversations((prev) =>
        prev.map((conv) => ({
          ...conv,
          participants: conv.participants.map((p) =>
            p.userId === userId ? { ...p, user: { ...p.user, isOnline } } : p
          ),
        }))
      );
    };

    socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, onReceiveMessage);
    socket.on(SOCKET_EVENTS.MESSAGES_READ, onMessagesRead);
    socket.on(SOCKET_EVENTS.USER_STATUS, onUserStatus);

    return () => {
      socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, onReceiveMessage);
      socket.off(SOCKET_EVENTS.MESSAGES_READ, onMessagesRead);
      socket.off(SOCKET_EVENTS.USER_STATUS, onUserStatus);
    };
  }, [socket, activeChat?.id, dbUser?.id]);

  // 4. Request permission automatically on mount
  useEffect(() => {
    if (dbUser?.id) {
      requestNotificationPermission();
    }
  }, [dbUser?.id, conversations, selectChat]);
  // Keep activeChat synced with live online status updates
  const syncedActiveChat = activeChat
    ? conversations.find((c) => c.id === activeChat.id) || activeChat
    : null;

  return {
    conversations,
    setConversations,
    activeChat: syncedActiveChat,
    selectChat,
  };
}
