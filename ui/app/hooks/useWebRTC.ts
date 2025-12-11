import { useEffect, useRef, useState } from "react";
import {
  socketService,
  type SignalAnswer,
  type SignalIce,
  type SignalOffer,
} from "~/services/socketService";

export const useWebRTC = (localStream?: MediaStream) => {
  const [remoteStream, setRemoteStream] = useState<MediaStream | undefined>(
    undefined
  );
  const peerConnection = useRef<RTCPeerConnection | null>(null);

  useEffect(() => {
    if (!localStream) return;

    peerConnection.current = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    const pc = peerConnection.current;

    localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));

    pc.ontrack = (event) => {
      console.log("Track received:", event.streams[0]);
      const [incomingStream] = event.streams;
      setRemoteStream(new MediaStream(incomingStream.getTracks()));

      incomingStream.onremovetrack = () => {
        console.log("Track removed");
        setRemoteStream(new MediaStream(incomingStream.getTracks()));
      };
    };

    const handlePeerJoined = async () => {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socketService.sendOffer(offer);
    };
    const handleOffer = async (msg: SignalOffer) => {
      console.log("receive offer: ", msg.data.sdp);
      await pc.setRemoteDescription(new RTCSessionDescription(msg.data.sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socketService.sendAnswer(answer);
    };
    const handleAnswer = async (msg: SignalAnswer) => {
      console.log("Received Answer: ", msg.data.sdp);
      await pc.setRemoteDescription(new RTCSessionDescription(msg.data.sdp));
    };
    const handleIce = async (msg: SignalIce) => {
      if (msg.data.candidate) {
        console.log("Received Ice: ", msg.data.candidate);
        await pc.addIceCandidate(new RTCIceCandidate(msg.data.candidate));
      }
    };

    socketService.on("peer-joined", handlePeerJoined);
    socketService.on("offer", handleOffer);
    socketService.on("answer", handleAnswer);
    socketService.on("ice-candidate", handleIce);

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketService.sendIce(event.candidate);
      }
    };

    return () => {
      socketService.off("offer", handleOffer);
      socketService.off("answer", handleAnswer);
      socketService.off("ice-candidate", handleIce);

      pc.close();
    };
  }, [localStream]);

  return { remoteStream };
};
