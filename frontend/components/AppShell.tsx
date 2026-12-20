"use client";
import { usePathname } from "next/navigation";
import Navbar from "./Navbar";
import Footer from "./Footer";
import SoundProvider from "./SoundProvider";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const isAdminRoute = pathname.startsWith("/control-x9k7m2");

  if (isAdminRoute) {
    return <div className="min-h-screen bg-[#0b1020] text-slate-100">{children}</div>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fcf9fb] text-[#1b1421]">
      <SoundProvider />
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-4 py-4">{children}</main>
      <Footer />
    </div>
  );
}
