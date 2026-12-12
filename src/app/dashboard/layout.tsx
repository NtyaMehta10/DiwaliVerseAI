"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SwarnaTopBar } from "@/components/swarna/SwarnaTopBar";
import { FloatingDock } from "@/components/swarna/FloatingDock";
import type { DockRoute } from "@/components/swarna/types";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const activeRoute: DockRoute = pathname?.startsWith("/dashboard/memes")
    ? "memes"
    : "palace";

  return (
    <div className="min-h-screen flex flex-col">
      <SwarnaTopBar activeRoute={activeRoute} />
      <main className="flex-1 pt-10 pb-36 px-4 sm:px-8 max-w-7xl mx-auto w-full">
        {children}
      </main>
      <FloatingDock activeRoute={activeRoute} />
    </div>
  );
}
