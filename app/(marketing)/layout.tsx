"use client"


import { usePathname } from "next/navigation"
import Header from "@/components/landing/header"
import { Footer } from "@/components/landing/footer"
import "@/app/globals.css"

export default function MarketingLayout({
  children
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  // Identify if the current route is for the dashboard.
  const isDashboardRoute = pathname.startsWith("/dashboard")
  const isConciergeRoute = pathname === "/"

  if (isConciergeRoute) return children

  return (
    <div
      className={`pb-20 ${!isDashboardRoute ? "bg-gradient-to-r from-rose-100 to-teal-100" : ""}`}
    >
      {!isDashboardRoute && <Header />}

      <main>{children}</main>

      {!isDashboardRoute && <Footer />}
    </div>
  )
}
