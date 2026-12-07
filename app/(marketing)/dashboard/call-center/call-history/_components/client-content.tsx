"use client"

import { CallHistoryHeader } from "@/components/call-center/call-history/header"
import { CallHistoryTable } from "@/components/call-center/call-history/table"
import { CallHistoryFilters } from "@/components/call-center/call-history/filters"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CallMetricsCards } from "@/components/call-center/call-history/metrics-cards"
import { DateRangeProvider } from "@/app/(marketing)/dashboard/_components/date-range-context"

export function CallHistoryContent() {
  return (
    <DateRangeProvider>
      <div className="flex flex-col gap-6">
        <CallHistoryHeader />

        <Tabs defaultValue="all" className="space-y-4">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="all">All Calls</TabsTrigger>
              <TabsTrigger value="incoming">Incoming</TabsTrigger>
              <TabsTrigger value="outgoing">Outgoing</TabsTrigger>
              <TabsTrigger value="missed">Missed</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="all" className="space-y-4">
            <CallMetricsCards type="all" />
            <CallHistoryFilters />
            <CallHistoryTable />
          </TabsContent>

          <TabsContent value="incoming">
            <CallMetricsCards type="incoming" />
            <CallHistoryFilters />
            <CallHistoryTable type="incoming" />
          </TabsContent>
          <TabsContent value="outgoing">
            <CallMetricsCards type="outgoing" />
            <CallHistoryFilters />
            <CallHistoryTable type="outgoing" />
          </TabsContent>
          <TabsContent value="missed">
            <CallMetricsCards type="missed" />
            <CallHistoryFilters />
            <CallHistoryTable type="missed" />
          </TabsContent>
        </Tabs>
      </div>
    </DateRangeProvider>
  )
}
