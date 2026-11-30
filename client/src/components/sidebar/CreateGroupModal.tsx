"use client";

import React, { useState } from "react";
import { X, Users } from "lucide-react";
import { useSocket } from "@/context/SocketContext";
import { Conversation, User } from "@/types/chat";
import { searchUsersApi } from "@/services/user.service";
import { createGroupChatApi } from "@/services/conversation.service";
import { SOCKET_EVENTS } from "@/config/socketEvents";
import { getFallbackAvatar } from "@/lib/formatters";

interface Props {
  onClose: () => void;
  onGroupCreated: (group: Conversation) => void;
}

export default function CreateGroupModal({ onClose, onGroupCreated }: Props) {
  const { dbUser, socket } = useSocket();
  const [groupName, setGroupName] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  const handleSearch = async (val: string) => {
    setQuery(val);
    if (!val.trim() || !dbUser) {
      setResults([]);
      return;
    }

    try {
      const data = await searchUsersApi(val.trim(), dbUser.id);
      setResults(Array.isArray(data) ? data : []);
    } catch (error) {
      console.warn("Error searching users:", error);
      setResults([]);
    }
  };

  const toggleUser = (user: User) => {
    setSelectedUsers((prev) =>
      prev.some((u) => u.id === user.id)
        ? prev.filter((u) => u.id !== user.id)
        : [...prev, user]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || selectedUsers.length === 0 || !dbUser || isCreating) return;

    setIsCreating(true);
    try {
      const group = await createGroupChatApi({
        creatorId: dbUser.id,
        groupName: groupName.trim(),
        memberIds: selectedUsers.map((u) => u.id),
      });

      if (group?.id) {
        socket?.emit(SOCKET_EVENTS.JOIN_CONVERSATIONS, [group.id]);
        onGroupCreated(group);
        onClose();
      }
    } catch (error) {
      console.warn("Failed to create group:", error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl bg-[#202c33] p-5 text-white shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-medium">
            <Users size={20} className="text-[#00a884]" /> New Group Chat
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-gray-400 hover:bg-[#2a3942] hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleCreate} className="space-y-3">
          <input
            type="text"
            placeholder="Group Subject (e.g. Dev Team)"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="w-full rounded-lg bg-[#2a3942] px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none"
          />

          <input
            type="text"
            placeholder="Search members by name or email..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full rounded-lg bg-[#2a3942] px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none"
          />

          {selectedUsers.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedUsers.map((u) => (
                <span
                  key={u.id}
                  onClick={() => toggleUser(u)}
                  className="cursor-pointer rounded-full bg-[#005c4b] px-2.5 py-1 text-xs hover:bg-[#007a63]"
                >
                  {u.username} ×
                </span>
              ))}
            </div>
          )}

          <div className="max-h-44 divide-y divide-[#2a3942] overflow-y-auto rounded-lg bg-[#111b21]">
            {results.length === 0 ? (
              <p className="py-4 text-center text-xs text-gray-500">
                {query ? "No matching users" : "Type above to search users"}
              </p>
            ) : (
              results.map((u, idx) => {
                const picked = selectedUsers.some((s) => s.id === u.id);
                return (
                  <div
                    key={u.id || `group-user-${idx}`}
                    onClick={() => toggleUser(u)}
                    className={`flex cursor-pointer items-center justify-between px-3 py-2.5 text-sm transition ${
                      picked ? "bg-[#2a3942]" : "hover:bg-[#202c33]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={u.avatarUrl || getFallbackAvatar(u.username)}
                        alt={u.username}
                        className="h-8 w-8 rounded-full object-cover"
                      />
                      <span>{u.username}</span>
                    </div>
                    <span className="text-xs font-medium text-[#00a884]">
                      {picked ? "Selected" : "+ Add"}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <button
            type="submit"
            disabled={!groupName.trim() || selectedUsers.length === 0 || isCreating}
            className="w-full rounded-lg bg-[#00a884] py-2.5 text-sm font-semibold text-[#111b21] transition hover:bg-[#06cf9c] disabled:opacity-50"
          >
            {isCreating ? "Creating..." : "Create Group"}
          </button>
        </form>
      </div>
    </div>
  );
}
