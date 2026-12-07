"use client"

import { ThemeProvider } from "next-themes"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import CallDataTable from "@/app/(marketing)/dashboard/_components/call_data_table"
import { DatePickerWithRange } from "./_components/datepicker"
import { ComboboxDemo } from "./_components/call_table_filter"
import { DefaultToggle } from "./_components/theme-toggle"
import { RealTimeMetrics } from "./_components/real-time-metrics"
import { RealTimeCallVolumeChart } from "./_components/real-time-chart"
import { DateRangeProvider } from "./_components/date-range-context"
import { useState } from "react"

export default function Page() {
  const [theme, setTheme] = useState<"light" | "dark">("light")
  const toggleTheme = () =>
    setTheme(prev => (prev === "light" ? "dark" : "light"))
  return (
    // Wrapping with ThemeProvider makes the toggle work only on this page.
    <ThemeProvider attribute="class" defaultTheme="light">
      <DateRangeProvider>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/">HomePage</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Dashboard</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="pr-4">
            <DefaultToggle />
          </div>
          <div className="ml-auto flex items-center gap-4 pr-4">
            <DatePickerWithRange />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          {/* Real-time metrics cards */}
          <RealTimeMetrics />
          
          {/* Real-time call volume chart */}
          <RealTimeCallVolumeChart />
          
          {/* Call data table */}
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Call Data</CardTitle>
              <ComboboxDemo />
            </CardHeader>
            <CardContent className="p-0">
              <CallDataTable />
            </CardContent>
          </Card>
        </div>
      </DateRangeProvider>
    </ThemeProvider>
  )
}
