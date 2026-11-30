"use client";

import React from "react";
import { Loader2, Mic, Paperclip, Send, Smile, Trash2 } from "lucide-react";
import { Message } from "@/types/chat";

interface MessageInputProps {
  inputText: string;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  isUploading: boolean;
  showEmojiPicker: boolean;
  setShowEmojiPicker: React.Dispatch<React.SetStateAction<boolean>>;
  isRecordingAudio: boolean;
  recordingSeconds: number;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onTyping: (val: string) => void;
  onSendMessage: (e: React.FormEvent) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onStartRecording: () => void;
  onStopRecording: (send: boolean) => void;
  formatDuration: (sec: number) => string;
  replyingTo: Message | null;
  onCancelReply: () => void
}

const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏", "🔥", "🎉"];

export default function MessageInput({
  inputText,
  setInputText,
  isUploading,
  showEmojiPicker,
  setShowEmojiPicker,
  replyingTo,
  isRecordingAudio,
  recordingSeconds,
  fileInputRef,
  onTyping,
  onCancelReply,
  onSendMessage,
  onFileChange,
  onStartRecording,
  onStopRecording,
  formatDuration,
}: MessageInputProps) {
  return (
    <>
      {showEmojiPicker && (
        <div className="flex items-center gap-2 border-t border-[#2a3942] bg-[#202c33] px-4 py-2">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => setInputText((prev) => prev + emoji)}
              className="rounded-lg p-1.5 text-lg transition hover:bg-[#2a3942]"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {isRecordingAudio ? (
        <div className="flex h-16 shrink-0 items-center justify-between bg-[#202c33] px-4">
          <button
            type="button"
            onClick={() => onStopRecording(false)}
            title="Cancel recording"
            className="rounded-full p-2 text-red-400 transition hover:bg-[#2a3942]"
          >
            <Trash2 size={20} />
          </button>

          <div className="flex items-center gap-2.5 text-sm font-medium text-gray-200">
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-red-500" />
            <span>Recording {formatDuration(recordingSeconds)}</span>
          </div>

          <button
            type="button"
            onClick={() => onStopRecording(true)}
            title="Send voice note"
            className="rounded-full bg-[#00a884] p-2.5 text-[#111b21] transition hover:bg-[#06cf9c]"
          >
            <Send size={18} />
          </button>
        </div>
      ) : (
        <form
          onSubmit={onSendMessage}
          className="flex shrink-0 items-center gap-2 bg-[#202c33] px-2.5 py-2.5 sm:gap-3 sm:px-4"
        >
          <button
            type="button"
            onClick={() => setShowEmojiPicker((prev) => !prev)}
            className={`rounded-full p-1.5 transition hover:bg-[#2a3942] ${showEmojiPicker ? "text-[#00a884]" : "text-gray-400 hover:text-gray-200"
              }`}
          >
            <Smile size={22} />
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={onFileChange}
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
            className="hidden"
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            title="Attach media or document"
            className="rounded-full p-1.5 text-gray-400 transition hover:bg-[#2a3942] hover:text-gray-200 disabled:opacity-50"
          >
            {isUploading ? (
              <Loader2 size={22} className="animate-spin text-[#00a884]" />
            ) : (
              <Paperclip size={22} />
            )}
          </button>
          {replyingTo && (
            <div className="flex items-center justify-between border-t border-[#2a3942] bg-[#182229] px-4 py-2 text-xs">
              <div className="min-w-0 flex-1 border-l-4 border-[#00a884] pl-2.5">
                <p className="font-semibold text-[#00a884]">
                  Replying to {replyingTo.sender?.username}
                </p>
                <p className="truncate text-gray-300">
                  {replyingTo.content || `📎 ${replyingTo.mediaType || "Media"}`}
                </p>
              </div>
              <button
                type="button"
                onClick={onCancelReply}
                className="ml-2 rounded-full p-1 text-gray-400 hover:bg-[#2a3942] hover:text-white"
              >
                ✕
              </button>
            </div>
          )}

          <input
            type="text"
            placeholder={isUploading ? "Uploading media..." : "Type a message"}
            value={inputText}
            onChange={(e) => onTyping(e.target.value)}
            className="min-w-0 flex-1 rounded-xl bg-[#2a3942] px-3.5 py-2.5 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#00a884]"
          />

          {inputText.trim() ? (
            <button
              type="submit"
              disabled={isUploading}
              className="shrink-0 rounded-full bg-[#00a884] p-2.5 text-[#111b21] transition hover:bg-[#06cf9c] disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          ) : (
            <button
              type="button"
              disabled={isUploading}
              onClick={onStartRecording}
              title="Record voice note"
              className="shrink-0 rounded-full bg-[#00a884] p-2.5 text-[#111b21] transition hover:bg-[#06cf9c] disabled:opacity-50"
            >
              <Mic size={18} />
            </button>
          )}
        </form>
      )}
    </>
  );
}
