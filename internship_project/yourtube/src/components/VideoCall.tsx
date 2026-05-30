"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  PhoneOff,
  Circle,
  Square,
  Download,
} from "lucide-react";
import { Button } from "./ui/button";
import { getSocket, disconnectSocket } from "@/lib/socket";
import { useUser } from "@/lib/AuthContext";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

interface VideoCallProps {
  roomId: string;
}

export default function VideoCall({ roomId }: VideoCallProps) {
  const { user } = useUser();
  const router = useRouter();
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const remoteSocketIdRef = useRef<string | null>(null);
  const isInitiatorRef = useRef(false);

  const [connected, setConnected] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharingScreen, setSharingScreen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [status, setStatus] = useState("Connecting...");

  const cleanup = useCallback(() => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    screenStreamRef.current = null;
    disconnectSocket();
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
  }, [recordingUrl]);

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    pc.onicecandidate = (e) => {
      if (e.candidate && remoteSocketIdRef.current) {
        getSocket().emit("ice-candidate", {
          roomId,
          candidate: e.candidate,
          to: remoteSocketIdRef.current,
        });
      }
    };

    pc.ontrack = (e) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = e.streams[0];
      }
      setConnected(true);
      setStatus("Connected");
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
        setStatus("Call ended");
      }
    };

    return pc;
  }, [roomId]);

  const addLocalTracks = useCallback((pc: RTCPeerConnection) => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getTracks().forEach((track) => {
      pc.addTrack(track, stream);
    });
  }, []);

  const startCallAsInitiator = useCallback(async () => {
    const pc = createPeerConnection();
    addLocalTracks(pc);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    if (remoteSocketIdRef.current) {
      getSocket().emit("offer", {
        roomId,
        offer,
        to: remoteSocketIdRef.current,
      });
    }
  }, [roomId, createPeerConnection, addLocalTracks]);

  useEffect(() => {
    if (!roomId || !user) return;

    let mounted = true;

    async function init() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        if (!mounted) return;
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        const socket = getSocket();

        const onRoomJoined = async ({
          isInitiator,
          peers = [],
        }: {
          isInitiator: boolean;
          peers?: string[];
        }) => {
          isInitiatorRef.current = isInitiator;
          if (peers.length > 0) {
            remoteSocketIdRef.current = peers[0];
          }
          setStatus(isInitiator ? "Waiting for friend..." : "Joining call...");
        };

        const onUserJoined = async ({ socketId }: { socketId: string }) => {
          remoteSocketIdRef.current = socketId;
          if (isInitiatorRef.current) {
            await startCallAsInitiator();
          }
        };

        const onOffer = async ({
          offer,
          from,
        }: {
          offer: RTCSessionDescriptionInit;
          from: string;
        }) => {
          remoteSocketIdRef.current = from;
          const pc = createPeerConnection();
          addLocalTracks(pc);
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit("answer", { roomId, answer, to: from });
        };

        const onAnswer = async ({ answer }: { answer: RTCSessionDescriptionInit }) => {
          await pcRef.current?.setRemoteDescription(new RTCSessionDescription(answer));
        };

        const onIce = async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
          try {
            await pcRef.current?.addIceCandidate(new RTCIceCandidate(candidate));
          } catch {
            /* ignore late candidates */
          }
        };

        const onUserLeft = () => {
          setStatus("Friend left the call");
          setConnected(false);
        };

        socket.on("room-joined", onRoomJoined);
        socket.on("user-joined", onUserJoined);
        socket.on("offer", onOffer);
        socket.on("answer", onAnswer);
        socket.on("ice-candidate", onIce);
        socket.on("user-left", onUserLeft);

        socket.emit("join-room", {
          roomId,
          userName: user.name || user.email,
        });
      } catch (err) {
        console.error(err);
        setStatus("Camera/mic permission required");
      }
    }

    init();

    return () => {
      mounted = false;
      const socket = getSocket();
      socket.off("room-joined");
      socket.off("user-joined");
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");
      socket.off("user-left");
      socket.emit("leave-room", { roomId });
      cleanup();
    };
  }, [roomId, user, cleanup, createPeerConnection, addLocalTracks, startCallAsInitiator]);

  const toggleMic = () => {
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !micOn;
    });
    setMicOn(!micOn);
  };

  const toggleCam = () => {
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !camOn;
    });
    setCamOn(!camOn);
  };

  const shareScreen = async () => {
    try {
      if (sharingScreen) {
        screenStreamRef.current?.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
        const camTrack = await navigator.mediaDevices.getUserMedia({ video: true });
        const videoTrack = camTrack.getVideoTracks()[0];
        const sender = pcRef.current
          ?.getSenders()
          .find((s) => s.track?.kind === "video");
        if (sender) await sender.replaceTrack(videoTrack);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = localStreamRef.current;
        }
        setSharingScreen(false);
        return;
      }

      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      screenStreamRef.current = displayStream;
      const screenTrack = displayStream.getVideoTracks()[0];
      screenTrack.onended = () => setSharingScreen(false);

      const sender = pcRef.current
        ?.getSenders()
        .find((s) => s.track?.kind === "video");
      if (sender) await sender.replaceTrack(screenTrack);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = displayStream;
      }
      setSharingScreen(true);
    } catch (err) {
      console.error("Screen share failed:", err);
    }
  };

  const buildRecordingStream = (): MediaStream | null => {
    const combined = new MediaStream();
    localStreamRef.current?.getAudioTracks().forEach((t) => combined.addTrack(t));
    const remoteStream = remoteVideoRef.current?.srcObject as MediaStream | null;
    remoteStream?.getAudioTracks().forEach((t) => combined.addTrack(t));
    const videoTrack =
      screenStreamRef.current?.getVideoTracks()[0] ||
      localStreamRef.current?.getVideoTracks()[0];
    if (videoTrack) combined.addTrack(videoTrack);
    return combined.getTracks().length ? combined : null;
  };

  const startRecording = () => {
    const stream = buildRecordingStream();
    if (!stream) return;
    recordedChunksRef.current = [];
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      setRecordingUrl(url);
    };
    recorder.start(1000);
    mediaRecorderRef.current = recorder;
    setRecording(true);
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const saveRecordingLocally = () => {
    if (!recordingUrl) return;
    const a = document.createElement("a");
    a.href = recordingUrl;
    a.download = `call-recording-${roomId}-${Date.now()}.webm`;
    a.click();
  };

  const endCall = () => {
    getSocket().emit("leave-room", { roomId });
    cleanup();
    router.push("/call");
  };

  return (
    <div className="flex flex-col h-full min-h-screen bg-gray-950 text-white">
      <div className="flex items-center gap-2 p-3 border-b border-gray-800">
        <Button variant="ghost" size="sm" onClick={endCall} className="text-white">
          ← Back
        </Button>
        <span className="text-sm text-gray-400 truncate">Room: {roomId}</span>
      </div>
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2 p-4">
        <div className="relative rounded-lg overflow-hidden bg-black aspect-video">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover"
          />
          <span className="absolute bottom-2 left-2 text-xs bg-black/60 px-2 py-1 rounded">
            You {sharingScreen && "(sharing screen)"}
          </span>
        </div>
        <div className="relative rounded-lg overflow-hidden bg-black aspect-video">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
          <span className="absolute bottom-2 left-2 text-xs bg-black/60 px-2 py-1 rounded">
            Friend
          </span>
        </div>
      </div>

      <p className="text-center text-sm text-gray-400 pb-2">{status}</p>

      <div className="flex flex-wrap items-center justify-center gap-3 p-4 border-t border-gray-800">
        <Button variant="secondary" size="icon" onClick={toggleMic} title="Mic">
          {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </Button>
        <Button variant="secondary" size="icon" onClick={toggleCam} title="Camera">
          {camOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </Button>
        <Button
          variant={sharingScreen ? "default" : "secondary"}
          size="icon"
          onClick={shareScreen}
          title="Share screen (pick YouTube tab)"
        >
          <MonitorUp className="w-5 h-5" />
        </Button>
        {!recording ? (
          <Button variant="secondary" onClick={startRecording} disabled={!connected}>
            <Circle className="w-4 h-4 mr-2 text-red-500 fill-red-500" />
            Record
          </Button>
        ) : (
          <Button variant="secondary" onClick={stopRecording}>
            <Square className="w-4 h-4 mr-2" />
            Stop
          </Button>
        )}
        {recordingUrl && (
          <Button variant="outline" onClick={saveRecordingLocally}>
            <Download className="w-4 h-4 mr-2" />
            Save to device
          </Button>
        )}
        <Button variant="destructive" size="icon" onClick={endCall} title="End call">
          <PhoneOff className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}
