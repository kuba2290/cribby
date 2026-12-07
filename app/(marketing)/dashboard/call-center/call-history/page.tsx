// app/(marketing)/dashboard/call-center/call-history/page.tsx
import { Metadata } from "next"
import { CallHistoryContent } from "./_components/client-content"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "@/components/ui/breadcrumb"
import { ThemeToggle } from "@/components/ui/theme-toggle"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

export const metadata: Metadata = {
  title: "Call History | Dashboard",
  description: "View and manage your call history"
}

export default function CallHistoryPage() {
  return (
    <div className="flex flex-col h-screen">
      {/* Header Section */}
      <header className="flex h-16 shrink-0 items-center gap-4 px-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="h-6" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/">HomePage</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Call History</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Theme Toggle - Right-aligned */}
        <div className="ml-auto flex items-center gap-4">
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 p-4 pt-0">
        <CallHistoryContent />
      </div>
    </div>
  )
}