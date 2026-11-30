"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSocket } from "@/context/SocketContext";
import { Conversation, User } from "@/types/chat";
import { searchUsersApi } from "@/services/user.service";
import { createDirectChatApi } from "@/services/conversation.service";
import { SOCKET_EVENTS } from "@/config/socketEvents";

interface UseSidebarProps {
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  setActiveChat: (chat: Conversation) => void;
}

export function useSidebar({ setConversations, setActiveChat }: UseSidebarProps) {
  const { dbUser, socket } = useSocket();
  const [isSearching, setIsSearching] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!searchQuery.trim() || !dbUser?.id) {
      setSearchResults([]);
      setIsSearchingUsers(false);
      return;
    }

    const timer = setTimeout(async () => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsSearchingUsers(true);
      try {
        const users = await searchUsersApi(searchQuery.trim(), dbUser.id, controller.signal);
        setSearchResults(Array.isArray(users) ? users : []);
      } catch (error: unknown) {
        if ((error as Error).name !== "AbortError") {
          console.warn("Failed to search users:", error);
          setSearchResults([]);
        }
      } finally {
        setIsSearchingUsers(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, dbUser?.id]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const closeSearch = () => {
    abortControllerRef.current?.abort();
    setIsSearching(false);
    setSearchQuery("");
    setSearchResults([]);
  };

  const startChat = async (targetUser: User) => {
    if (!dbUser) return;

    try {
      const conversation = await createDirectChatApi(dbUser.id, targetUser.id);
      if (!conversation?.id) return;

      setConversations((prev) => {
        const list = Array.isArray(prev) ? prev : [];
        const exists = list.some((c) => c.id === conversation.id);
        return exists ? list : [conversation, ...list];
      });

      socket?.emit(SOCKET_EVENTS.JOIN_CONVERSATIONS, [conversation.id]);
      setActiveChat(conversation);
      closeSearch();
    } catch (error) {
      console.warn("Failed to start chat:", error);
    }
  };

  return {
    dbUser,
    isSearching,
    setIsSearching,
    showGroupModal,
    setShowGroupModal,
    searchQuery,
    searchResults,
    isSearchingUsers,
    handleSearch,
    closeSearch,
    startChat,
  };
}
