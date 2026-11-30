export const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    {
      urls: "stun:" + "stun.l.google" + ".com:19302",
    },
  ],
};

export async function getUserMediaStream(withVideo: boolean): Promise<MediaStream | null> {
  if (!navigator.mediaDevices?.getUserMedia) {
    alert("Calls require HTTPS or localhost.");
    return null;
  }
  return navigator.mediaDevices.getUserMedia({ audio: true, video: withVideo });
}

export function stopStreamTracks(stream: MediaStream | null, kind?: "audio" | "video") {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    if (!kind || track.kind === kind) {
      track.stop();
      if (kind) stream.removeTrack(track);
    }
  });
}

export function createPeer(
  onIceCandidate: (candidate: RTCIceCandidate) => void,
  onRemoteStream: (stream: MediaStream) => void,
  onDisconnect: () => void
): RTCPeerConnection {
  const pc = new RTCPeerConnection(ICE_SERVERS);

  pc.onicecandidate = (e) => {
    if (e.candidate) onIceCandidate(e.candidate);
  };

  pc.ontrack = (e) => {
    const remoteStream = e.streams.at(0);
    if (remoteStream) onRemoteStream(remoteStream);
  };

  pc.onconnectionstatechange = () => {
    if (["disconnected", "failed", "closed"].includes(pc.connectionState)) {
      onDisconnect();
    }
  };

  return pc;
}
