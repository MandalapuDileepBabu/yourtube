"use client";

import { useRouter } from "next/router";
import VideoCall from "@/components/VideoCall";
import { useUser } from "@/lib/AuthContext";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function CallRoomPage() {
  const router = useRouter();
  const { roomId } = router.query;
  const { user } = useUser();

  if (!user) {
    return (
      <div className="flex-1 p-8 text-center text-white bg-gray-950 min-h-screen">
        <p className="mb-4">Please sign in to join the call.</p>
        <Link href="/call">
          <Button>Back to calls</Button>
        </Link>
      </div>
    );
  }

  if (!roomId || typeof roomId !== "string") {
    return <div className="flex-1 p-8 text-center">Loading room...</div>;
  }

  return (
    <div className="flex-1 w-full">
      <VideoCall roomId={roomId} />
    </div>
  );
}
