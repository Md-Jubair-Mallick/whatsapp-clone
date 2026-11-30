"use client";

import React, { useState } from "react";
import { X, Users } from "lucide-react";
import { useSocket } from "@/context/SocketContext";
import { Conversation, User } from "@/types/chat";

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

  const handleSearch = async (val: string) => {
    setQuery(val);
    if (!val.trim() || !dbUser) return setResults([]);
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/users/search?query=${encodeURIComponent(val)}&currentUserId=${dbUser.id}`
    );
    const data = await res.json();
    if (Array.isArray(data)) setResults(data);
  };

  const toggleUser = (user: User) => {
    setSelectedUsers((prev) =>
      prev.some((u) => u.id === user.id) ? prev.filter((u) => u.id !== user.id) : [...prev, user]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || selectedUsers.length === 0 || !dbUser) return;

    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/conversations/group`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creatorId: dbUser.id,
        groupName: groupName.trim(),
        memberIds: selectedUsers.map((u) => u.id),
      }),
    });

    const group: Conversation = await res.json();
    if (res.ok && group?.id) {
      socket?.emit("join_conversations", [group.id]);
      onGroupCreated(group);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl bg-[#202c33] p-5 text-white shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-medium">
            <Users size={20} className="text-[#00a884]" /> New Group Chat
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleCreate} className="space-y-3">
          <input
            type="text"
            placeholder="Group Subject (e.g. Dev Team)"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="w-full rounded-lg bg-[#2a3942] px-3 py-2 text-sm focus:outline-none"
          />

          <input
            type="text"
            placeholder="Search members to add..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full rounded-lg bg-[#2a3942] px-3 py-2 text-sm focus:outline-none"
          />

          {selectedUsers.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedUsers.map((u) => (
                <span key={u.id} className="rounded-full bg-[#005c4b] px-2.5 py-1 text-xs">
                  {u.username}
                </span>
              ))}
            </div>
          )}

          <div className="max-h-40 overflow-y-auto divide-y divide-[#2a3942]">
            {results.map((u) => {
              const picked = selectedUsers.some((s) => s.id === u.id);
              return (
                <div
                  key={u.id}
                  onClick={() => toggleUser(u)}
                  className={`flex cursor-pointer items-center justify-between px-2 py-2 text-sm ${
                    picked ? "bg-[#2a3942]" : "hover:bg-[#111b21]"
                  }`}
                >
                  <span>{u.username}</span>
                  <span className="text-xs text-[#00a884]">{picked ? "Selected" : "+ Add"}</span>
                </div>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={!groupName.trim() || selectedUsers.length === 0}
            className="w-full rounded-lg bg-[#00a884] py-2 text-sm font-semibold text-[#111b21] hover:bg-[#06cf9c] disabled:opacity-50"
          >
            Create Group
          </button>
        </form>
      </div>
    </div>
  );
}
