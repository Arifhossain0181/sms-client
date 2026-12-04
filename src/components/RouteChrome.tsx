"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/app/modules/share/navbar";
import Footer from "@/app/modules/share/Footer";
import RagChatbotWidget from "@/components/RagChatbotWidget";

export default function RouteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard = pathname?.startsWith("/dashboard");
  useAuth();

  if (isDashboard) {
    return (
      <>
        {children}
        <RagChatbotWidget />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 pt-24">{children}</main>
      <Footer />
      <RagChatbotWidget />
    </>
  );
}
