"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Monitor,
  PhoneOff,
  User,
} from "lucide-react";

export default function VideoRoomPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = use(params);
  const router = useRouter();
  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-white">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 bg-zinc-900/80 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center">
            <Video className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold">
              Video Room: {roomId}
            </h1>
            <p className="text-xs text-zinc-400">Eye GO Telehealth</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Connected
          </span>
        </div>
      </div>

      {/* Video Area */}
      <div className="flex-1 flex items-center justify-center p-6 gap-6">
        {/* Clinic / Patient Side */}
        <div className="relative flex-1 max-w-2xl aspect-video bg-zinc-800 rounded-2xl border border-zinc-700 flex flex-col items-center justify-center gap-4 overflow-hidden">
          <div className="h-20 w-20 rounded-full bg-zinc-700 flex items-center justify-center">
            <User className="h-10 w-10 text-zinc-400" />
          </div>
          <span className="text-sm text-zinc-400 font-medium">
            Clinic Camera
          </span>
          <div className="absolute bottom-3 left-3 bg-black/60 text-xs px-2.5 py-1 rounded-md text-zinc-300">
            Clinic / Patient
          </div>
        </div>

        {/* OD Side */}
        <div className="relative flex-1 max-w-2xl aspect-video bg-zinc-800 rounded-2xl border border-zinc-700 flex flex-col items-center justify-center gap-4 overflow-hidden">
          <div className="h-20 w-20 rounded-full bg-zinc-700 flex items-center justify-center">
            <User className="h-10 w-10 text-zinc-400" />
          </div>
          <span className="text-sm text-zinc-400 font-medium">
            OD Camera
          </span>
          <div className="absolute bottom-3 left-3 bg-black/60 text-xs px-2.5 py-1 rounded-md text-zinc-300">
            Remote OD
          </div>
        </div>
      </div>

      {/* Demo Banner */}
      <div className="text-center py-2 text-xs text-zinc-500 bg-zinc-900/50">
        This is a demo placeholder. In production, this will use Daily.co for
        HIPAA-compliant video calls.
      </div>

      {/* Controls Bar */}
      <div className="flex items-center justify-center gap-4 py-5 bg-zinc-900 border-t border-zinc-800">
        {/* Camera Toggle */}
        <button
          onClick={() => setCameraOn(!cameraOn)}
          className={`flex items-center justify-center h-12 w-12 rounded-full transition-colors ${
            cameraOn
              ? "bg-zinc-700 hover:bg-zinc-600 text-white"
              : "bg-red-600/90 hover:bg-red-500 text-white"
          }`}
          title={cameraOn ? "Turn camera off" : "Turn camera on"}
        >
          {cameraOn ? (
            <Video className="h-5 w-5" />
          ) : (
            <VideoOff className="h-5 w-5" />
          )}
        </button>

        {/* Mic Toggle */}
        <button
          onClick={() => setMicOn(!micOn)}
          className={`flex items-center justify-center h-12 w-12 rounded-full transition-colors ${
            micOn
              ? "bg-zinc-700 hover:bg-zinc-600 text-white"
              : "bg-red-600/90 hover:bg-red-500 text-white"
          }`}
          title={micOn ? "Mute microphone" : "Unmute microphone"}
        >
          {micOn ? (
            <Mic className="h-5 w-5" />
          ) : (
            <MicOff className="h-5 w-5" />
          )}
        </button>

        {/* Screen Share */}
        <button
          onClick={() => setScreenSharing(!screenSharing)}
          className={`flex items-center justify-center h-12 w-12 rounded-full transition-colors ${
            screenSharing
              ? "bg-teal-600 hover:bg-teal-500 text-white"
              : "bg-zinc-700 hover:bg-zinc-600 text-white"
          }`}
          title={screenSharing ? "Stop sharing" : "Share screen"}
        >
          <Monitor className="h-5 w-5" />
        </button>

        {/* End Call */}
        <button
          onClick={() => router.push("/")}
          className="flex items-center justify-center h-12 w-14 rounded-full bg-red-600 hover:bg-red-500 text-white transition-colors"
          title="End call"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
