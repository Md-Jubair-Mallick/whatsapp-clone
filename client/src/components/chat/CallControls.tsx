"use client";

import React from "react";
import { Mic, MicOff, Phone, PhoneOff, RefreshCw, Video, VideoOff } from "lucide-react";
import { CallStatus } from "@/hooks/useVoiceCall";

interface CallControlsProps {
  status: CallStatus;
  isVideo: boolean;
  isMuted: boolean;
  isCameraOff: boolean;
  onAccept: () => void;
  onHangUp: () => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onSwitchMode: () => void;
}

export default function CallControls({
  status,
  isVideo,
  isMuted,
  isCameraOff,
  onAccept,
  onHangUp,
  onToggleMute,
  onToggleCamera,
  onSwitchMode,
}: CallControlsProps) {
  return (
    <div
      className={`z-20 flex items-center justify-center gap-3.5 ${
        isVideo
          ? "absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-[#111b21]/85 px-6 py-3 backdrop-blur-md"
          : "mt-6"
      }`}
    >
      {status === "ringing" ? (
        <>
          <button
            type="button"
            onClick={onHangUp}
            title="Decline"
            className="rounded-full bg-red-600 p-4 text-white transition hover:bg-red-500"
          >
            <PhoneOff size={22} />
          </button>
          <button
            type="button"
            onClick={onAccept}
            title="Accept"
            className="animate-bounce rounded-full bg-[#00a884] p-4 text-[#111b21] transition hover:bg-[#06cf9c]"
          >
            {isVideo ? <Video size={22} /> : <Phone size={22} />}
          </button>
        </>
      ) : (
        <>
          {status === "connected" && (
            <>
              <button
                type="button"
                onClick={onToggleMute}
                title={isMuted ? "Unmute" : "Mute"}
                className={`rounded-full p-3.5 transition ${
                  isMuted ? "bg-white text-[#111b21]" : "bg-[#2a3942] text-white hover:bg-[#374852]"
                }`}
              >
                {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
              </button>

              {isVideo && (
                <button
                  type="button"
                  onClick={onToggleCamera}
                  title={isCameraOff ? "Turn camera on" : "Turn camera off"}
                  className={`rounded-full p-3.5 transition ${
                    isCameraOff
                      ? "bg-white text-[#111b21]"
                      : "bg-[#2a3942] text-white hover:bg-[#374852]"
                  }`}
                >
                  {isCameraOff ? <VideoOff size={20} /> : <Video size={20} />}
                </button>
              )}

              <button
                type="button"
                onClick={onSwitchMode}
                title={isVideo ? "Switch to Voice Call" : "Switch to Video Call"}
                className="flex items-center gap-1.5 rounded-full bg-[#00a884]/20 px-3.5 py-3 text-xs font-medium text-[#00a884] transition hover:bg-[#00a884]/30"
              >
                <RefreshCw size={16} />
                <span>{isVideo ? "Voice" : "Video"}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onHangUp}
            title="End Call"
            className="rounded-full bg-red-600 p-3.5 text-white transition hover:bg-red-500"
          >
            <PhoneOff size={20} />
          </button>
        </>
      )}
    </div>
  );
}
