"use client";

import React from "react";
import { User } from "@/types/chat";
import { CallStatus } from "@/hooks/useVoiceCall";
import CallControls from "./CallControls";

interface VoiceCallModalProps {
  status: CallStatus;
  remoteUser: User | null;
  isVideo: boolean;
  isMuted: boolean;
  isCameraOff: boolean;
  localVideoRef: React.RefObject<HTMLVideoElement | null>;
  remoteMediaRef: React.RefObject<HTMLVideoElement | null>;
  onAccept: () => void;
  onHangUp: () => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onSwitchMode: () => void;
}

export default function VoiceCallModal(props: VoiceCallModalProps) {
  const { status, remoteUser, isVideo, isCameraOff, localVideoRef, remoteMediaRef } = props;

  if (status === "idle" || !remoteUser) return null;

  const avatar =
    remoteUser.avatarUrl ||
    `https://ui-avatars.com{encodeURIComponent(
      remoteUser.username
    )}&background=00a884&color=fff`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div
        className={`relative flex flex-col items-center justify-between overflow-hidden rounded-2xl bg-[#202c33] text-white shadow-2xl transition-all duration-300 ${
          isVideo ? "h-[80dvh] w-full max-w-3xl" : "w-full max-w-xs p-6 text-center"
        }`}
      >
        <video
          ref={remoteMediaRef}
          autoPlay
          playsInline
          className={
            isVideo && status === "connected" ? "h-full w-full bg-black object-cover" : "hidden"
          }
        />

        {isVideo && status !== "ringing" && (
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className={`absolute right-4 top-4 z-20 h-32 w-24 rounded-xl border-2 border-[#00a884] bg-black object-cover shadow-lg sm:h-40 sm:w-32 ${
              isCameraOff ? "hidden" : "block"
            }`}
          />
        )}

        {(!isVideo || status !== "connected") && (
          <div className="z-10 flex flex-1 flex-col items-center justify-center p-6 text-center">
            <img
              src={avatar}
              alt={remoteUser.username}
              className="h-24 w-24 rounded-full object-cover ring-4 ring-[#00a884]/40"
            />
            <h3 className="mt-4 text-xl font-medium">{remoteUser.username}</h3>
            <p className="mt-1 text-sm text-[#00a884]">
              {status === "calling" && (isVideo ? "Video calling..." : "Calling...")}
              {status === "ringing" && (isVideo ? "Incoming video call..." : "Incoming voice call...")}
              {status === "connected" && "Connected (Voice)"}
            </p>
          </div>
        )}

        <CallControls {...props} />
      </div>
    </div>
  );
}
