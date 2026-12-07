"use client"

import { useEffect } from "react"
import { Card } from "@/components/ui/card"
import { useCallMetrics } from "@/hooks/useCallMetrics"
import { useDateRange } from "@/app/(marketing)/dashboard/_components/date-range-context"
import { PhoneCall, CalendarCheck, Clock, CheckCircle2, DollarSign} from "lucide-react"

interface CallMetricsCardsProps {
  type?: "all" | "incoming" | "outgoing" | "missed"
}

export function CallMetricsCards({ type = "all" }: CallMetricsCardsProps) {
  const { dateRange } = useDateRange();
  
  // Use secure API hook instead of direct Supabase subscription
  const { 
    data: callMetrics, 
    isLoading,
    error,
    dataSource
  } = useCallMetrics({
    startDate: dateRange.from || undefined,
    endDate: dateRange.to || undefined,
    refreshInterval: 100000, // Refresh every 100 seconds
    debug: true // Enable debugging
  });

  // Debug logs
  useEffect(() => {
    console.log('Call metrics data for cards:', callMetrics?.length || 0, 'records', { dataSource });
    if (error) {
      console.error('Call metrics error in cards:', error);
    }
  }, [callMetrics, error, dataSource]);

  // Filter calls based on the selected type
  const filteredCalls = callMetrics?.filter(call => {
    if (type === "all") return true;
    if (type === "incoming" && call.callType === "incoming") return true;
    if (type === "outgoing" && call.callType === "outgoing") return true;
    if (type === "missed" && call.callType === "missed") return true;
    return false;
  }) || [];

  // Calculate metrics
  const totalCalls = filteredCalls.length;
  
  // Calculate average duration
  const calculateAverageDuration = () => {
    const callsWithDuration = filteredCalls.filter(call => call.duration);
    if (callsWithDuration.length === 0) return "0m 0s";
    
    const totalDuration = callsWithDuration.reduce((sum, call) => sum + (call.duration || 0), 0);
    const avgDuration = totalDuration / callsWithDuration.length;
    
    const minutes = Math.floor(avgDuration / 60);
    const seconds = Math.floor(avgDuration % 60);
    
    return `${minutes}m ${seconds}s`;
  };
  
  // Calculate success rate
  const calculateSuccessRate = () => {
    if (totalCalls === 0) return "0%";
    
    // For the new data structure, we'll consider successful calls based on callType
    // Assuming "missed" calls are unsuccessful and all others are successful
    const completedCalls = filteredCalls.filter(
      call => call.callType?.toLowerCase() !== "missed"
    ).length;
    
    const rate = (completedCalls / totalCalls) * 100;
    return `${Math.round(rate)}%`;
  };
  
  // Calculate average call cost
  const calculateAverageCallCost = () => {
    const callsWithCost = filteredCalls.filter(call => call.callCost !== undefined && call.callCost !== null);
    if (callsWithCost.length === 0) return "$0.00";
    
    const totalCost = callsWithCost.reduce(
      (sum, call) => sum + (call.callCost || 0), 0
    );
    
    const avg = totalCost / callsWithCost.length;
    return `$${avg.toFixed(2)}`;
  };
  
  // Calculate total appointments booked
  const calculateTotalBookings = () => {
    const appointmentsBooked = filteredCalls.filter(call => call.appointmentBooked === true).length;
    return appointmentsBooked;
  };

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {[...Array(5)].map((_, i) => (
          <Card key={i} className="p-4">
            <div className="space-y-2 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              <div className="h-6 bg-gray-200 rounded w-1/3"></div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  // If there's an error, show it in a more subtle way
  if (error) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 col-span-4">
          <div className="text-red-500">
            <h3 className="font-medium">Error loading metrics</h3>
            <p className="text-sm">{error}</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
      <Card className="p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">Total Calls</h3>
            <PhoneCall className="h-4 w-4 text-muted-foreground"/>
          </div>
          <div className="text-2xl font-bold">{totalCalls}</div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">Total Bookings</h3>
            <CalendarCheck className="h-4 w-4 text-muted-foreground"/>
          </div>
          <div className="text-2xl font-bold">{calculateTotalBookings()}</div>
          <div className="text-xs text-muted-foreground">
            {totalCalls > 0 ? `${Math.round((calculateTotalBookings() / totalCalls) * 100)}% conversion` : '0% conversion'}
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">Average Duration</h3>
            <Clock className="h-4 w-4 text-muted-foreground"/>
          </div>
          <div className="text-2xl font-bold">{calculateAverageDuration()}</div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">Success Rate</h3>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground"/>
          </div>
          <div className="text-2xl font-bold">{calculateSuccessRate()}</div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">Average Cost</h3>
            <DollarSign className="h-4 w-4 text-muted-foreground"/>
          </div>
          <div className="text-2xl font-bold">{calculateAverageCallCost()}</div>
        </div>
      </Card>
    </div>
  );
}
