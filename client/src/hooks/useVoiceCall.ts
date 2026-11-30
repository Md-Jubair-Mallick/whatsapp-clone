"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSocket } from "@/context/SocketContext";
import { User } from "@/types/chat";
import { createPeer, getUserMediaStream, stopStreamTracks } from "@/lib/webrtc";
import { SOCKET_EVENTS } from "@/config/socketEvents";
import { soundManager } from "@/lib/sounds";
import { showBrowserNotification } from "@/lib/notifications";

export type CallStatus = "idle" | "calling" | "ringing" | "connected";

export function useVoiceCall() {
  const { socket, dbUser } = useSocket();
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [remoteUser, setRemoteUser] = useState<User | null>(null);
  const [incomingOffer, setIncomingOffer] = useState<RTCSessionDescriptionInit | null>(null);
  const [isVideoCall, setIsVideoCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  const peerRef = useRef<RTCPeerConnection | null>(null);
  const videoSenderRef = useRef<RTCRtpSender | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteMediaRef = useRef<HTMLVideoElement | null>(null);
  const remoteUserIdRef = useRef<string | null>(null);

  const cleanupCall = useCallback(() => {
    peerRef.current?.close();
    peerRef.current = null;
    videoSenderRef.current = null;
    stopStreamTracks(localStreamRef.current);
    localStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteMediaRef.current) remoteMediaRef.current.srcObject = null;
    remoteUserIdRef.current = null;
    setIncomingOffer(null);
    setRemoteUser(null);
    setIsVideoCall(false);
    setIsMuted(false);
    setIsCameraOff(false);
    setCallStatus("idle");
  }, []);

  const syncLocalPreview = useCallback((stream: MediaStream | null) => {
    setTimeout(() => {
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
    }, 50);
  }, []);

  const setupPeer = useCallback(
    (targetId: string, stream: MediaStream) => {
      const pc = createPeer(
        (candidate) => socket?.emit(SOCKET_EVENTS.ICE_CANDIDATE, { toUserId: targetId, candidate }),
        (remoteStream) => {
          if (remoteMediaRef.current) remoteMediaRef.current.srcObject = remoteStream;
        },
        cleanupCall
      );
      stream.getTracks().forEach((track) => {
        const sender = pc.addTrack(track, stream);
        if (track.kind === "video") videoSenderRef.current = sender;
      });
      peerRef.current = pc;
      return pc;
    },
    [socket, cleanupCall]
  );

  const enableLocalCamera = useCallback(async () => {
    const pc = peerRef.current;
    if (!pc || !navigator.mediaDevices?.getUserMedia) return false;

    const camStream = await navigator.mediaDevices.getUserMedia({ video: true });
    const videoTrack = camStream.getVideoTracks().at(0);
    if (!videoTrack) return false;

    if (!localStreamRef.current) localStreamRef.current = new MediaStream();
    localStreamRef.current.addTrack(videoTrack);

    if (videoSenderRef.current) {
      await videoSenderRef.current.replaceTrack(videoTrack);
    } else {
      videoSenderRef.current = pc.addTrack(videoTrack, localStreamRef.current);
      const targetId = remoteUserIdRef.current;
      if (socket && targetId) {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit(SOCKET_EVENTS.RENEGOTIATE_CALL, { toUserId: targetId, offer, isVideo: true });
      }
    }

    syncLocalPreview(localStreamRef.current);
    return true;
  }, [socket, syncLocalPreview]);

  const disableLocalCamera = useCallback(async () => {
    if (videoSenderRef.current) await videoSenderRef.current.replaceTrack(null);
    stopStreamTracks(localStreamRef.current, "video");
    syncLocalPreview(null);
    setIsCameraOff(false);
  }, [syncLocalPreview]);

  // Play Web Audio ringtone or dial tone based on call state
  useEffect(() => {
    if (callStatus === "ringing") {
      soundManager.startRingtone();
    } else if (callStatus === "calling") {
      soundManager.startDialTone();
    } else {
      soundManager.stopAllLoops();
    }

    return () => {
      soundManager.stopAllLoops();
    };
  }, [callStatus]);

  const startCall = async (targetUser: User, conversationId: string, withVideo = false) => {
    if (!socket || !dbUser) return;
    try {
      const stream = await getUserMediaStream(withVideo);
      if (!stream) return;

      localStreamRef.current = stream;
      remoteUserIdRef.current = targetUser.id;
      setRemoteUser(targetUser);
      setIsVideoCall(withVideo);
      setCallStatus("calling");
      if (withVideo) syncLocalPreview(stream);

      const pc = setupPeer(targetUser.id, stream);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.emit(SOCKET_EVENTS.CALL_USER, {
        toUserId: targetUser.id,
        fromUser: dbUser,
        offer,
        conversationId,
        isVideo: withVideo,
      });
    } catch {
      alert("Could not access camera/microphone.");
      cleanupCall();
    }
  };

  const acceptCall = async () => {
    if (!socket || !remoteUser || !incomingOffer) return;
    try {
      const stream = await getUserMediaStream(isVideoCall);
      if (!stream) return;

      localStreamRef.current = stream;
      if (isVideoCall) syncLocalPreview(stream);

      const pc = setupPeer(remoteUser.id, stream);
      await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit(SOCKET_EVENTS.ANSWER_CALL, { toUserId: remoteUser.id, answer });
      setCallStatus("connected");
    } catch {
      hangUp();
    }
  };

  const switchCallMode = async () => {
    const targetId = remoteUserIdRef.current;
    if (!socket || !targetId || callStatus !== "connected") return;

    const nextIsVideo = !isVideoCall;
    try {
      if (nextIsVideo) {
        const ok = await enableLocalCamera();
        if (!ok) return;
      } else {
        await disableLocalCamera();
      }
      setIsVideoCall(nextIsVideo);
      socket.emit(SOCKET_EVENTS.SWITCH_CALL_MODE, { toUserId: targetId, isVideo: nextIsVideo });
    } catch {
      alert("Could not switch camera mode.");
    }
  };

  const hangUp = () => {
    if (socket && remoteUserIdRef.current) {
      socket.emit(SOCKET_EVENTS.END_CALL, { toUserId: remoteUserIdRef.current });
    }
    cleanupCall();
  };

  const toggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks().at(0);
    if (track) {
      track.enabled = !track.enabled;
      setIsMuted(!track.enabled);
    }
  };

  const toggleCamera = () => {
    const track = localStreamRef.current?.getVideoTracks().at(0);
    if (track) {
      track.enabled = !track.enabled;
      setIsCameraOff(!track.enabled);
    }
  };

  useEffect(() => {
    if (!socket) return;

    const onIncomingCall = ({
      fromUser,
      offer,
      isVideo,
    }: {
      fromUser: User;
      offer: RTCSessionDescriptionInit;
      isVideo?: boolean;
    }) => {
      remoteUserIdRef.current = fromUser.id;
      setRemoteUser(fromUser);
      setIncomingOffer(offer);
      setIsVideoCall(Boolean(isVideo));
      setCallStatus("ringing");

      if (typeof document !== "undefined" && document.hidden) {
        showBrowserNotification({
          title: fromUser.username,
          body: isVideo ? "📹 Incoming video call..." : "📞 Incoming voice call...",
          ...(fromUser.avatarUrl ? { icon: fromUser.avatarUrl } : {}),
          tag: `call-${fromUser.id}`,
        });
      }
    };

    const onCallAnswered = async ({ answer }: { answer: RTCSessionDescriptionInit }) => {
      await peerRef.current?.setRemoteDescription(new RTCSessionDescription(answer));
      setCallStatus("connected");
    };

    const onCallModeSwitched = async ({ isVideo }: { isVideo: boolean }) => {
      setIsVideoCall(isVideo);
      if (isVideo) await enableLocalCamera().catch(() => { });
      else await disableLocalCamera();
    };

    const onRenegotiateOffer = async ({ offer }: { offer: RTCSessionDescriptionInit }) => {
      const pc = peerRef.current;
      const targetId = remoteUserIdRef.current;
      if (!pc || !targetId) return;
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit(SOCKET_EVENTS.RENEGOTIATE_ANSWER, { toUserId: targetId, answer });
    };

    const onRenegotiateAnswer = async ({ answer }: { answer: RTCSessionDescriptionInit }) => {
      await peerRef.current?.setRemoteDescription(new RTCSessionDescription(answer));
    };

    const onIceCandidate = async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
      if (candidate) await peerRef.current?.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => { });
    };

    socket.on(SOCKET_EVENTS.INCOMING_CALL, onIncomingCall);
    socket.on(SOCKET_EVENTS.CALL_ANSWERED, onCallAnswered);
    socket.on(SOCKET_EVENTS.CALL_MODE_SWITCHED, onCallModeSwitched);
    socket.on(SOCKET_EVENTS.RENEGOTIATE_OFFER, onRenegotiateOffer);
    socket.on(SOCKET_EVENTS.RENEGOTIATE_ANSWER, onRenegotiateAnswer);
    socket.on(SOCKET_EVENTS.ICE_CANDIDATE, onIceCandidate);
    socket.on(SOCKET_EVENTS.CALL_ENDED, cleanupCall);

    return () => {
      socket.off("incoming_call", onIncomingCall);
      socket.off("call_answered", onCallAnswered);
      socket.off("call_mode_switched", onCallModeSwitched);
      socket.off("renegotiate_offer", onRenegotiateOffer);
      socket.off("renegotiate_answer", onRenegotiateAnswer);
      socket.off("ice_candidate", onIceCandidate);
      socket.off("call_ended", cleanupCall);
    };
  }, [socket, cleanupCall, enableLocalCamera, disableLocalCamera]);


  useEffect(() => {
    if (callStatus === "ringing") {
      soundManager.startRingtone();
    } else if (callStatus === "calling") {
      soundManager.startDialTone();
    } else {
      soundManager.stopAllLoops();
    }

    return () => {
      soundManager.stopAllLoops();
    };
  }, [callStatus]);
  return {
    callStatus,
    remoteUser,
    isVideoCall,
    isMuted,
    isCameraOff,
    localVideoRef,
    remoteMediaRef,
    startCall,
    acceptCall,
    switchCallMode,
    hangUp,
    toggleMute,
    toggleCamera,
  };
}
