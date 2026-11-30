"use client";

import React from "react";
import { UserButton } from "@clerk/nextjs";
import { Loader2, MessageSquarePlus, Search, Users, X } from "lucide-react";
import { Conversation } from "@/types/chat";
import { useSidebar } from "@/hooks/useSidebar";
import { getFallbackAvatar } from "@/lib/formatters";
import ConversationItem from "./ConversationItem";
import CreateGroupModal from "../CreateGroupModal";

interface SidebarProps {
  conversations: Conversation[];
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  activeChat: Conversation | null;
  setActiveChat: (chat: Conversation) => void;
}

export default function Sidebar({
  conversations,
  setConversations,
  activeChat,
  setActiveChat,
}: SidebarProps) {
  const {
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
  } = useSidebar({ setConversations, setActiveChat });

  const safeConversations = Array.isArray(conversations) ? conversations : [];

  return (
    <aside className="flex h-full w-full shrink-0 flex-col border-r border-[#2a3942] bg-[#111b21] md:w-[360px] lg:w-[400px]">
      {/* Top Header */}
      <header className="flex h-16 shrink-0 items-center justify-between bg-[#202c33] px-4">
        <div className="flex min-w-0 items-center gap-3">
          <UserButton />
          <span className="truncate font-medium text-gray-200">{dbUser?.username}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowGroupModal(true)}
            title="New Group"
            className="rounded-full p-2 text-gray-300 transition hover:bg-[#2a3942]"
          >
            <Users size={20} />
          </button>
          <button
            type="button"
            onClick={() => (isSearching ? closeSearch() : setIsSearching(true))}
            title={isSearching ? "Close search" : "New Chat"}
            className="rounded-full p-2 text-gray-300 transition hover:bg-[#2a3942]"
          >
            {isSearching ? <X size={20} /> : <MessageSquarePlus size={20} />}
          </button>
        </div>
      </header>

      {/* Search Bar */}
      <div className="shrink-0 border-b border-[#222d34] p-2">
        <div className="flex items-center gap-2.5 rounded-xl bg-[#202c33] px-3 py-2">
          <Search size={18} className="shrink-0 text-gray-400" />
          <input
            type="text"
            placeholder={
              isSearching ? "Search users by name or email..." : "Search or start new chat"
            }
            value={searchQuery}
            onFocus={() => setIsSearching(true)}
            onChange={(e) => handleSearch(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder-gray-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => handleSearch("")}
              className="text-gray-400 hover:text-gray-200"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* User Search Results OR Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {isSearching ? (
          <div>
            <p className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#00a884]">
              Users on WhatsApp
            </p>
            {isSearchingUsers ? (
              <div className="flex items-center justify-center py-8 text-sm text-gray-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#00a884]" />
                Searching...
              </div>
            ) : searchResults.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-gray-500">
                {searchQuery ? "No matching users found" : "Type a name or email to find users"}
              </p>
            ) : (
              searchResults.map((user, idx) => (
                <div
                  key={user.id || `user-${idx}`}
                  onClick={() => startChat(user)}
                  className="flex cursor-pointer items-center gap-3 border-b border-[#222d34] px-4 py-3 transition hover:bg-[#202c33] active:bg-[#2a3942]"
                >
                  <img
                    src={user.avatarUrl || getFallbackAvatar(user.username)}
                    alt={user.username}
                    className="h-11 w-11 shrink-0 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate font-medium text-gray-100">{user.username}</h4>
                    <p className="truncate text-xs text-gray-400">{user.about || user.email}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : safeConversations.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center px-6 text-center text-sm text-gray-500">
            No conversations yet. Tap the new chat icon above to message someone.
          </div>
        ) : (
          safeConversations.map((conv, idx) => (
            <ConversationItem
              key={conv.id || `conv-${idx}`}
              conversation={conv}
              currentUserId={dbUser?.id}
              isSelected={activeChat?.id === conv.id}
              onSelect={setActiveChat}
            />
          ))
        )}
      </div>

      {/* Group Creation Modal */}
      {showGroupModal && (
        <CreateGroupModal
          onClose={() => setShowGroupModal(false)}
          onGroupCreated={(newGroup) => {
            setConversations((prev) => [newGroup, ...(Array.isArray(prev) ? prev : [])]);
            setActiveChat(newGroup);
          }}
        />
      )}
    </aside>
  );
}
