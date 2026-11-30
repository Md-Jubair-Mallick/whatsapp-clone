"use client";

import React from "react";
import { ArrowLeft, Phone, Video } from "lucide-react";
import { Conversation, User } from "@/types/chat";

interface ChatHeaderProps {
  activeChat: Conversation;
  partner?: User;
  chatTitle: string;
  chatAvatar: string;
  isPartnerTyping: boolean;
  onBack?: () => void;
  onStartCall?: (withVideo: boolean) => void;
}

export default function ChatHeader({
  activeChat,
  partner,
  chatTitle,
  chatAvatar,
  isPartnerTyping,
  onStartCall,
  onBack,
}: ChatHeaderProps) {
  return (
    <header className="z-10 flex h-16 shrink-0 items-center justify-between border-b border-[#222d34] bg-[#202c33] px-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chats"
            className="rounded-full p-1.5 text-gray-300 hover:bg-[#2a3942] md:hidden"
          >
            <ArrowLeft size={20} />
          </button>
        )}
        <div className="relative shrink-0">
          <img
            src={chatAvatar}
            alt={chatTitle}
            className="h-10 w-10 rounded-full object-cover ring-1 ring-white/10"
          />
          {!activeChat.isGroup && partner?.isOnline && (
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#202c33] bg-[#00a884]" />
          )}
        </div>
        <div className="min-w-0">
          <h3 className="truncate font-medium text-gray-100">{chatTitle}</h3>
          <p className="truncate text-xs text-gray-400">
            {isPartnerTyping ? (
              <span className="font-medium text-[#00a884]">typing...</span>
            ) : activeChat.isGroup ? (
              `${activeChat.participants?.length || 0} members`
            ) : partner?.isOnline ? (
              <span className="text-[#00a884]">online</span>
            ) : (
              "offline"
            )}
          </p>
        </div>
        {!activeChat.isGroup && partner && onStartCall && (
  <div className="flex items-center gap-1">
    <button
      type="button"
      onClick={() => onStartCall(true)}
      title="Video Call"
      className="rounded-full p-2 text-gray-300 transition hover:bg-[#2a3942] hover:text-[#00a884]"
    >
      <Video size={20} />
    </button>
    <button
      type="button"
      onClick={() => onStartCall(false)}
      title="Voice Call"
      className="rounded-full p-2 text-gray-300 transition hover:bg-[#2a3942] hover:text-[#00a884]"
    >
      <Phone size={20} />
    </button>
  </div>
)}


      </div>
    </header>
  );
}
