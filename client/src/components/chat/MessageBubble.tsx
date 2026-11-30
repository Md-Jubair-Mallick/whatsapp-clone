"use client";

import React, { useState } from "react";
import { Ban, FileText, Phone, PhoneMissed, Reply, SmilePlus, Trash2, Video } from "lucide-react";
import { Message } from "@/types/chat";

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  isGroup: boolean;
  onReply: (msg: Message) => void;
  onReact: (messageId: string, emoji: string) => void;
  onDeleteForEveryone: (messageId: string) => void;
  onDeleteForMe: (messageId: string) => void;
}

const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

export default function MessageBubble({
  message,
  isMine,
  isGroup,
  onReply,
  onReact,
  onDeleteForEveryone,
  onDeleteForMe,
}: MessageBubbleProps) {
  const [showReactions, setShowReactions] = useState(false);
  const [showDeleteMenu, setShowDeleteMenu] = useState(false);

  const isMenuOpen = showReactions || showDeleteMenu;

  if (message.mediaType === "call") {
  const isMissed = message.content?.toLowerCase().startsWith("missed");
  const isVideo = message.content?.toLowerCase().includes("video");

  return (
    <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div
        className={`flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
          isMine
            ? "rounded-tr-none bg-[#005c4b] text-white"
            : "rounded-tl-none bg-[#202c33] text-gray-100"
        }`}
      >
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
            isMissed ? "bg-red-500/20 text-red-400" : "bg-[#00a884]/20 text-[#00a884]"
          }`}
        >
          {isMissed ? (
            <PhoneMissed size={18} />
          ) : isVideo ? (
            <Video size={18} />
          ) : (
            <Phone size={18} />
          )}
        </div>

        <div>
          <p className="font-medium leading-tight">{message.content}</p>
          <p className="mt-0.5 text-[11px] text-gray-300/80">
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      </div>
    </div>
  );
}

  return (
    <div
      className={`group relative flex items-center gap-1.5 ${
        isMine ? "justify-end" : "justify-start"
      }`}
      onMouseLeave={() => setShowReactions(false)}
    >
      {/* Hover Action Toolbar (Left side for own messages) */}
      {isMine && (
        <div
          className={`flex items-center gap-1 transition ${
            isMenuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setShowDeleteMenu((prev) => !prev);
              setShowReactions(false);
            }}
            title="Delete options"
            className="rounded-full p-1 text-gray-400 hover:bg-[#202c33] hover:text-red-400"
          >
            <Trash2 size={15} />
          </button>

          {!message.isDeleted && (
            <>
              <button
                type="button"
                onClick={() => {
                  setShowReactions((prev) => !prev);
                  setShowDeleteMenu(false);
                }}
                title="React"
                className="rounded-full p-1 text-gray-400 hover:bg-[#202c33] hover:text-gray-200"
              >
                <SmilePlus size={15} />
              </button>
              <button
                type="button"
                onClick={() => onReply(message)}
                title="Reply"
                className="rounded-full p-1 text-gray-400 hover:bg-[#202c33] hover:text-gray-200"
              >
                <Reply size={15} />
              </button>
            </>
          )}
        </div>
      )}

      {/* Message Bubble */}
      <div
        className={`relative max-w-[85%] rounded-2xl px-3.5 py-2 text-sm shadow-sm sm:max-w-[70%] md:max-w-[60%] ${
          isMine
            ? "rounded-tr-none bg-[#005c4b] text-white"
            : "rounded-tl-none bg-[#202c33] text-gray-100"
        }`}
      >
        {/* Delete Options Popover */}
        {showDeleteMenu && (
          <div
            className={`absolute bottom-full z-30 pb-2 ${
              isMine ? "right-0" : "left-0"
            }`}
          >
            <div className="flex w-44 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#233138] py-1 text-xs text-gray-200 shadow-xl">
              {isMine && !message.isDeleted && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteForEveryone(message.id);
                    setShowDeleteMenu(false);
                  }}
                  className="px-3.5 py-2 text-left text-red-400 transition hover:bg-[#182229]"
                >
                  Delete for everyone
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onDeleteForMe(message.id);
                  setShowDeleteMenu(false);
                }}
                className="px-3.5 py-2 text-left transition hover:bg-[#182229]"
              >
                Delete for me
              </button>
            </div>
          </div>
        )}
        
        {/* Quick Reaction Popover (bottom-full + pb-2 bridges the mouse hover gap) */}
        {showReactions && !message.isDeleted && (
          <div
            className={`absolute bottom-full z-30 pb-2 ${
              isMine ? "right-0" : "left-0"
            }`}
          >
            <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#2a3942] px-3 py-1.5 shadow-xl">
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onReact(message.id, emoji);
                    setShowReactions(false);
                  }}
                  className="text-lg leading-none transition hover:scale-125"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        {isGroup && !isMine && !message.isDeleted && (
          <p className="mb-1 text-xs font-semibold text-[#00a884]">{message.sender?.username}</p>
        )}

        {/* Quoted Parent Message */}
        {message.replyTo && !message.isDeleted && (
          <div className="mb-1.5 rounded-lg border-l-4 border-[#00a884] bg-black/25 px-2.5 py-1.5 text-xs">
            <p className="font-semibold text-[#00a884]">{message.replyTo.sender?.username}</p>
            <p className="truncate text-gray-300">
              {message.replyTo.isDeleted
                ? "🚫 This message was deleted"
                : message.replyTo.content || `📎 ${message.replyTo.mediaType || "Media"}`}
            </p>
          </div>
        )}

        {/* Deleted Placeholder vs Active Content */}
        {message.isDeleted ? (
          <p className="flex items-center gap-1.5 italic text-gray-300/75">
            <Ban size={14} />
            <span>This message was deleted</span>
          </p>
        ) : (
          <>
            {message.mediaUrl && message.mediaType === "image" && (
              <a href={message.mediaUrl} target="_blank" rel="noreferrer">
                <img
                  src={message.mediaUrl}
                  alt="attachment"
                  loading="lazy"
                  className="mb-1.5 max-h-72 w-full rounded-lg object-cover"
                />
              </a>
            )}

            {message.mediaUrl && message.mediaType === "video" && (
              <video
                src={message.mediaUrl}
                controls
                preload="metadata"
                className="mb-1.5 max-h-72 w-full rounded-lg"
              />
            )}

            {message.mediaUrl && message.mediaType === "audio" && (
              <audio
                src={message.mediaUrl}
                controls
                preload="metadata"
                className="mb-1 h-10 w-56 max-w-full sm:w-64"
              />
            )}

            {message.mediaUrl && message.mediaType === "file" && (
              <a
                href={message.mediaUrl}
                target="_blank"
                rel="noreferrer"
                className="mb-1 flex items-center gap-2 rounded-lg bg-black/20 px-3 py-2 text-xs underline hover:bg-black/30"
              >
                <FileText size={16} />
                <span>Download Attachment</span>
              </a>
            )}

            {message.content && (
              <p className="whitespace-pre-wrap break-words leading-relaxed">{message.content}</p>
            )}
          </>
        )}

        {/* Timestamp & Read Receipts */}
        <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-gray-300/80">
          <span>
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {isMine && !message.isDeleted && (
            <span
              className={
                message.status === "READ" ? "font-bold text-[#53bdeb]" : "text-gray-300/80"
              }
            >
              ✓✓
            </span>
          )}
        </div>

        {/* Reaction Badges */}
        {!message.isDeleted && message.reactions && message.reactions.length > 0 && (
          <div
            className={`mt-1 flex flex-wrap gap-1 ${isMine ? "justify-end" : "justify-start"}`}
          >
            {Object.entries(
              message.reactions.reduce<Record<string, number>>((acc, r) => {
                acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                return acc;
              }, {})
            ).map(([emoji, count]) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onReact(message.id, emoji)}
                className="flex items-center gap-1 rounded-full bg-[#111b21]/80 px-2 py-0.5 text-xs text-gray-200 shadow"
              >
                <span>{emoji}</span>
                {count > 1 && <span className="text-[10px] text-gray-400">{count}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Hover Action Toolbar (Right side for received messages) */}
      {!message.isDeleted && !isMine && (
        <div
          className={`flex items-center gap-1 transition ${
            showReactions ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={() => onReply(message)}
            title="Reply"
            className="rounded-full p-1 text-gray-400 hover:bg-[#202c33] hover:text-gray-200"
          >
            <Reply size={15} />
          </button>
          <button
            type="button"
            onClick={() => setShowReactions((prev) => !prev)}
            title="React"
            className="rounded-full p-1 text-gray-400 hover:bg-[#202c33] hover:text-gray-200"
          >
            <SmilePlus size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
