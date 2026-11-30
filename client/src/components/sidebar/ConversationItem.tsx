"use client";

import React from "react";
import { Conversation } from "@/types/chat";
import {
  formatLastMessagePreview,
  formatTime,
  getConversationDisplay,
} from "@/lib/formatters";

interface ConversationItemProps {
  conversation: Conversation;
  currentUserId?: string;
  isSelected: boolean;
  onSelect: (conv: Conversation) => void;
}

export default function ConversationItem({
  conversation,
  currentUserId,
  isSelected,
  onSelect,
}: ConversationItemProps) {
  const { partner, title, avatar, lastMsg } = getConversationDisplay(
    conversation,
    currentUserId
  );
  const unread = conversation.unreadCount || 0;

  return (
    <div
      onClick={() => onSelect(conversation)}
      className={`flex cursor-pointer items-center gap-3 border-b border-[#222d34] px-4 py-3 transition active:bg-[#2a3942] ${
        isSelected ? "bg-[#2a3942]" : "hover:bg-[#202c33]"
      }`}
    >
      <div className="relative shrink-0">
        <img src={avatar} alt={title} className="h-12 w-12 rounded-full object-cover" />
        {!conversation.isGroup && partner?.isOnline && (
          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#111b21] bg-[#00a884]" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h4 className="truncate font-medium text-gray-100">{title}</h4>
          {lastMsg && (
            <span
              className={`shrink-0 text-xs ${
                unread > 0 ? "font-semibold text-[#00a884]" : "text-gray-400"
              }`}
            >
              {formatTime(lastMsg.createdAt)}
            </span>
          )}
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p
            className={`truncate text-sm ${
              unread > 0 ? "font-medium text-gray-200" : "text-gray-400"
            }`}
          >
            {formatLastMessagePreview(lastMsg)}
          </p>

          {unread > 0 && (
            <span className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#00a884] px-1.5 text-[11px] font-bold text-[#111b21]">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
