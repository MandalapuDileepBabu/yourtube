"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { Phone, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useUser } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";

interface Friend {
  _id: string;
  name: string;
  email: string;
  image?: string;
}

export default function CallLobbyPage() {
  const { user } = useUser();
  const router = useRouter();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [roomInput, setRoomInput] = useState("");
  const [copied, setCopied] = useState(false);
  const myRoomId = user?._id ? `room-${user._id}` : "";

  useEffect(() => {
    if (!user?.email) return;
    axiosInstance
      .get(`/user/all?email=${encodeURIComponent(user.email)}`)
      .then((res) => setFriends(res.data))
      .catch(console.error);
  }, [user?.email]);

  const startCall = (roomId: string) => {
    if (roomId.trim()) router.push(`/call/${encodeURIComponent(roomId.trim())}`);
  };

  const copyRoomLink = () => {
    if (!myRoomId) return;
    const link = `${window.location.origin}/call/${myRoomId}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!user) {
    return (
      <div className="flex-1 p-8 text-center">
        <p className="mb-4">Sign in to start a video call with friends.</p>
        <Link href="/">
          <Button>Go home</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 max-w-2xl mx-auto w-full">
      <h1 className="text-2xl font-bold mb-2">Video Call</h1>
      <p className="text-gray-600 mb-4 text-sm">
        Call a friend or share your room link. Screen share and record save to your device.
      </p>
      <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        <p className="font-medium mb-2">How to call someone on localhost</p>
        <ol className="list-decimal list-inside space-y-1 text-blue-800">
          <li>
            <strong>Same laptop:</strong> Chrome + Incognito (or Firefox), sign in with{" "}
            <strong>two different Google accounts</strong>, open the same room link.
          </li>
          <li>
            <strong>Friend on your Wi‑Fi:</strong> use your PC IP instead of localhost in{" "}
            <code className="text-xs">.env.local</code> (e.g. BACKEND_URL=http://YOUR_IP:5000),
            restart both servers, share <code className="text-xs">http://YOUR_IP:3000/call/ROOM_ID</code>.
          </li>
          <li>
            <strong>Friend far away:</strong> deploy to Vercel + Render — localhost is only on your PC.
          </li>
        </ol>
      </div>

      <div className="border rounded-lg p-4 mb-6 bg-gray-50">
        <p className="text-sm font-medium mb-2">Your call room</p>
        <p className="text-xs text-gray-500 mb-3 font-mono break-all">{myRoomId}</p>
        <div className="flex gap-2">
          <Button onClick={() => startCall(myRoomId)} className="flex-1">
            <Phone className="w-4 h-4 mr-2" />
            Start / join my room
          </Button>
          <Button variant="outline" onClick={copyRoomLink}>
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      <div className="mb-6">
        <p className="text-sm font-medium mb-2">Join with room ID</p>
        <div className="flex gap-2">
          <Input
            placeholder="e.g. room-friend-id"
            value={roomInput}
            onChange={(e) => setRoomInput(e.target.value)}
          />
          <Button onClick={() => startCall(roomInput)} disabled={!roomInput.trim()}>
            Join
          </Button>
        </div>
      </div>

      <h2 className="text-lg font-semibold mb-3">Call a friend</h2>
      {friends.length === 0 ? (
        <p className="text-sm text-gray-500">No other users yet. Share your room link.</p>
      ) : (
        <ul className="space-y-2">
          {friends.map((f) => (
            <li
              key={f._id}
              className="flex items-center justify-between border rounded-lg p-3"
            >
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarImage src={f.image} />
                  <AvatarFallback>{f.name?.[0] || "U"}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm">{f.name || "User"}</p>
                  <p className="text-xs text-gray-500">{f.email}</p>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => startCall(`room-${[user._id, f._id].sort().join("-")}`)}
              >
                <Phone className="w-4 h-4 mr-1" />
                Call
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
