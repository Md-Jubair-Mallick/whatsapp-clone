"use client";

import { Loader2 } from "lucide-react";
import { useSocket } from "@/context/SocketContext";
import { useVoiceCall } from "@/hooks/useVoiceCall";
import Sidebar from "@/components/sidebar/Sidebar";
import ChatWindow from "@/components/chat/ChatWindow";
import { useConversations } from "@/hooks/useConversations";
import VoiceCallModal from "@/components/chat/VoiceCallModal";

export default function HomePage() {
  const { dbUser, serverError, retryConnection } = useSocket();
  const { conversations, setConversations, activeChat, selectChat } = useConversations();
  const voiceCall = useVoiceCall();

  if (!dbUser) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-[#111b21] text-sm text-gray-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#00a884]" />
        Connecting to WhatsApp...
      </div>
    );
  }

  return (
    <main className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#111b21]">
      {serverError && (
        <div className="flex shrink-0 items-center justify-between border-b border-amber-500/30 bg-amber-500/15 px-4 py-2 text-xs text-amber-200">
          <span>⚠️ {serverError}</span>
          <button
            type="button"
            onClick={retryConnection}
            className="rounded bg-amber-500/20 px-2.5 py-1 font-medium text-amber-100 hover:bg-amber-500/30"
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex min-h-0 w-full flex-1 overflow-hidden">
        <div className={`${activeChat ? "hidden md:flex" : "flex"} h-full w-full md:w-auto`}>
          <Sidebar
            conversations={conversations}
            setConversations={setConversations}
            activeChat={activeChat}
            setActiveChat={selectChat}
          />
        </div>

        <div className={`${activeChat ? "flex" : "hidden md:flex"} h-full min-w-0 flex-1`}>
          <ChatWindow
            activeChat={activeChat}
            onBack={() => selectChat(null)}
            onStartCall={voiceCall.startCall}
          />
        </div>
      </div>

      <VoiceCallModal
        status={voiceCall.callStatus}
        remoteUser={voiceCall.remoteUser}
        isVideo={voiceCall.isVideoCall}
        isMuted={voiceCall.isMuted}
        isCameraOff={voiceCall.isCameraOff}
        localVideoRef={voiceCall.localVideoRef}
        remoteMediaRef={voiceCall.remoteMediaRef}
        onAccept={voiceCall.acceptCall}
        onHangUp={voiceCall.hangUp}
        onToggleMute={voiceCall.toggleMute}
        onToggleCamera={voiceCall.toggleCamera}
        onSwitchMode={voiceCall.switchCallMode}
      />
    </main>
  );
}
