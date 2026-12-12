import { ReactNode } from "react"
import { SiteHeader } from "@/components/SiteHeader"

const DASHBOARD_NAV_LINKS = [
  { label: "Greetings", href: "/dashboard/greetings" },
  { label: "Memes", href: "/dashboard/memes" },
  { label: "Learn", href: "/learn" },
]

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SiteHeader
        variant="app"
        brandHref="/dashboard"
        navLinks={DASHBOARD_NAV_LINKS}
        primaryAction={{ label: "Sign Out", variant: "ghost" }}
      />
      <main id="main-content" tabIndex={-1} className="flex-1 py-12 px-6 max-w-7xl mx-auto w-full focus:outline-none">
        {children}
      </main>
    </div>
  )
}
