import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import { Toaster } from "@/components/ui/sonner";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { useRouter } from "next/router";
import { UserProvider } from "../lib/AuthContext";

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const isCallRoom = router.pathname.startsWith("/call/") && router.pathname !== "/call";

  return (
    <UserProvider>
      <div className="min-h-screen bg-white text-black">
        <title>Internship Project — YourTube</title>
        {!isCallRoom && <Header />}
        <Toaster />
        <div className="flex">
          {!isCallRoom && <Sidebar />}
          <Component {...pageProps} />
        </div>
      </div>
    </UserProvider>
  );
}
