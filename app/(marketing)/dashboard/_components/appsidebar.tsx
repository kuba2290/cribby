"use client"

import * as React from "react"
import {
  AudioWaveform,
  BookOpen,
  Bot,
  Command,
  Frame,
  GalleryVerticalEnd,
  Map,
  PieChart,
  Settings2,
  SquareTerminal,
  Menu
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail
} from "@/components/ui/sidebar"
import { TeamSwitcher } from "./team-switcher"
import { NavMain } from "./nav-main"
import { NavProjects } from "./nav-projects"
import { NavUser } from "./nav-user"

// This is sample data.
const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg"
  },
  teams: [
    {
      name: "CribblrAI",
      logo: GalleryVerticalEnd,
      plan: "Enterprise"
    },
    {
      name: "CribblrAI",
      logo: AudioWaveform,
      plan: "Startup"
    },
    {
      name: "CribblrAI",
      logo: Command,
      plan: "Free"
    }
  ],
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: SquareTerminal,
      isActive: true,
      items: [
      ]
    },
    {
      title: "Call Center",
      url: "/dashboard/call-center/call-history",
      icon: Bot,
      items: [
        {
          title: "Playground",
          url: "/dashboard/playground"
        }
      ]
    },
    {
      title: "Tools",
      url: "#",
      icon: BookOpen,
      items: [
        {
          title: "Calendar",
          url: "/dashboard/calendar"
        },
        {
          title: " Knowledgebase Upload",
          url: "/dashboard/kb-upload"
        }
      ]
    },
    {
      title: "Alert and Notifications",
      url: "#",
      icon: Settings2
    }
  ],
  projects: [
    {
      name: "Lead Generation",
      url: "#",
      icon: Frame
    },
    {
      name: "Lead Qualification",
      url: "#",
      icon: PieChart
    },
    {
      name: "Automated Follow Ups",
      url: "#",
      icon: Map
    }
  ]
}

export function AppSidebar({
  className,
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const [isOpen, setIsOpen] = React.useState(false)

  // Mobile sidebar using Sheet component
  const MobileSidebar = () => (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          className="fixed left-4 top-4 z-40 md:hidden"
          size="icon"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] p-0">
        <Sidebar collapsible="none" className="border-0">
          <SidebarHeader>
            <TeamSwitcher teams={data.teams} />
          </SidebarHeader>
          <SidebarContent>
            <NavMain items={data.navMain} onNavigate={() => setIsOpen(false)} />
            <NavProjects
              projects={data.projects}
              onNavigate={() => setIsOpen(false)}
            />
          </SidebarContent>
          <SidebarFooter>
            <NavUser />
          </SidebarFooter>
        </Sidebar>
      </SheetContent>
    </Sheet>
  )

  return (
    <>
      <MobileSidebar />
      <Sidebar
        collapsible="icon"
        className={cn("hidden md:flex", className)}
        {...props}
      >
        <SidebarHeader>
          <TeamSwitcher teams={data.teams} />
        </SidebarHeader>
        <SidebarContent>
          <NavMain items={data.navMain} onNavigate={() => setIsOpen(false)} />
          <NavProjects
            projects={data.projects}
            onNavigate={() => setIsOpen(false)}
          />
        </SidebarContent>
        <SidebarFooter>
          <NavUser />
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
    </>
  )
}
