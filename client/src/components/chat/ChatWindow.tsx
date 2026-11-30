"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { Conversation, User } from "@/types/chat";
import { useChatWindow } from "@/hooks/ChatWindow";
import ChatHeader from "./ChatHeader";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";

interface ChatWindowProps {
  activeChat: Conversation | null;
  onBack?: () => void;
  onStartCall?: (targetUser: User, conversationId: string, withVideo: boolean) => void;
}

export default function ChatWindow({ activeChat, onBack, onStartCall }: ChatWindowProps) {
  const chat = useChatWindow(activeChat);

  if (!activeChat) {
    return (
      <div className="hidden flex-1 flex-col items-center justify-center border-b-4 border-[#00a884] bg-[#222e35] px-6 text-center md:flex">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#2a3942] text-4xl">
          💬
        </div>
        <h2 className="text-2xl font-light text-gray-100">WhatsApp Web</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-gray-400">
          Send and receive messages, photos, videos, and voice notes in real time. Select a chat from the sidebar to begin.
        </p>
      </div>
    );
  }

  return (
    <section className="relative flex h-full w-full flex-1 flex-col bg-[#0b141a]">
      <ChatHeader
        activeChat={activeChat}
        partner={chat.partner}
        chatTitle={chat.chatTitle}
        chatAvatar={chat.chatAvatar}
        isPartnerTyping={chat.isPartnerTyping}
        onBack={onBack}
        onStartCall={
          chat.partner && onStartCall
            ? (withVideo) => onStartCall(chat.partner!, activeChat.id, withVideo)
            : undefined
        }
      />

      <div
        className="flex-1 space-y-2 overflow-y-auto px-3 py-4 sm:px-6"
        style={{
          backgroundImage: "radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      >
        {chat.isLoadingHistory ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#00a884]" />
            Loading messages...
          </div>
        ) : chat.messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <span className="rounded-lg bg-[#182229] px-4 py-2 text-xs text-gray-400 shadow">
              No messages yet. Say hello! 👋
            </span>
          </div>
        ) : (
          chat.messages.map((msg, idx) => (
            <MessageBubble
              key={msg.id || `msg-${idx}`}
              message={msg}
              isMine={msg.senderId === chat.dbUser?.id}
              isGroup={activeChat.isGroup}
              onReply={chat.setReplyingTo}
              onReact={chat.reactToMessage}
              onDeleteForEveryone={chat.deleteMessage}
              onDeleteForMe={chat.deleteMessageForMe}
            />
          ))

        )}
        <div ref={chat.messagesEndRef} />
      </div>

      <MessageInput
        inputText={chat.inputText}
        setInputText={chat.setInputText}
        isUploading={chat.isUploading}
        showEmojiPicker={chat.showEmojiPicker}
        setShowEmojiPicker={chat.setShowEmojiPicker}
        replyingTo={chat.replyingTo}
        onCancelReply={() => chat.setReplyingTo(null)}
        isRecordingAudio={chat.isRecordingAudio}
        recordingSeconds={chat.recordingSeconds}
        fileInputRef={chat.fileInputRef}
        onTyping={chat.handleTyping}
        onSendMessage={chat.handleSendMessage}
        onFileChange={chat.handleFileChange}
        onStartRecording={chat.startVoiceRecording}
        onStopRecording={chat.stopVoiceRecording}
        formatDuration={chat.formatDuration}
      />

    </section>
  );
}
