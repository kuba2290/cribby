"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Clock, Calendar, PhoneCall, DollarSign, CalendarCheck} from "lucide-react"
import { useEffect, useState } from "react"
import { useCallMetrics } from "@/hooks/useCallMetrics"
import { useDateRange } from "./date-range-context"

type CallMetric = {
  created_at: string;
  User_Id: string;
  callType: string;
  callCost: number;
  startTime: string;
  duration: number;
  phoneNumber: string;
  customerNumber: string;
  dialogueTranscript: string;
  sessionId: string;
  id?: string;
  [key: string]: any;
}

export function RealTimeMetrics() {
  const { dateRange } = useDateRange();
  
  // Use the same hook as the call history page for consistency
  const { 
    data: callMetrics, 
    error: subscriptionError, 
    isLoading,
    dataSource
  } = useCallMetrics({
    startDate: dateRange.from || undefined,
    endDate: dateRange.to || undefined,
    refreshInterval: 100000, // Refresh every 100 seconds to match call history
    debug: true
  });

  // Calculate metrics
  const calculateTotalCalls = () => {
    return displayData.length;
  };

  const calculateTotalDuration = () => {
    const callsWithDuration = displayData.filter(call => call.duration);
    if (callsWithDuration.length === 0) return "0h 0m 0s";
    
    const totalDuration = callsWithDuration.reduce((sum, call) => sum + (call.duration || 0), 0);

    const hours = Math.floor(totalDuration / 3600);
    const minutes = Math.floor((totalDuration % 3600) / 60);
    const seconds = Math.floor(totalDuration % 60);
    
    return `${hours}h ${minutes}m ${seconds}s`;
  };

  const calculateTotalCost = () => {
    const callsWithCost = displayData.filter(call => call.callCost);
    if (callsWithCost.length === 0) return "$0.00";
    
    const totalCost = callsWithCost.reduce((sum, call) => sum + (call.callCost || 0), 0);    
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    }).format(totalCost);
  };

  // Add this with other calculation functions
const calculateTotalBookings = () => {
  const appointmentsBooked = displayData.filter(
    call => call.appointmentBooked === true
  ).length;
  return appointmentsBooked;
};

  const calculateSuccessRate = () => {
    if (displayData.length === 0) return "0%";
    
    const successfulCalls = displayData.filter(call => call.callType !== "missed").length;
    const rate = (successfulCalls / displayData.length) * 100;
    
    return `${Math.round(rate)}%`;
  };

  const calculateConversionRate = () => {
    if (displayData.length === 0) return "0%";
    
    const appointmentsBooked = displayData.filter(call => call.appointmentBooked === true).length;
    const rate = (appointmentsBooked / displayData.length) * 100;
    
    return `${Math.round(rate)}%`;
  };

  // Use empty array as fallback data if there's an error
  const displayData = subscriptionError ? [] : callMetrics;

  return (
    <div className="flex overflow-x-auto pb-4 gap-4">
      <Card className="min-w-[200px] flex-1">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Calls
          </CardTitle>
          <PhoneCall className="text-muted-foreground size-4" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {isLoading ? (
              <span className="animate-pulse">Loading...</span>
            ) : (
              calculateTotalCalls()
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            Real-time call metrics
          </p>
        </CardContent>
      </Card>
      
      <Card className="min-w-[200px] flex-1">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Duration
          </CardTitle>
          <Clock className="text-muted-foreground size-4" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {isLoading ? (
              <span className="animate-pulse">Loading...</span>
            ) : (
              calculateTotalDuration()
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            Duration of all calls
          </p>
        </CardContent>
      </Card>
      
      <Card className="min-w-[200px] flex-1">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Appointments Booked
          </CardTitle>
          <CalendarCheck className="text-muted-foreground size-4" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {isLoading ? (
              <span className="animate-pulse">Loading...</span>
            ) : (
              calculateTotalBookings()
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            Conversion Rate:{" "}
            {isLoading ? (
              <span className="animate-pulse">...</span>
            ) : (
              calculateConversionRate()
            )}
          </p>
        </CardContent>
      </Card>

      <Card className="min-w-[200px] flex-1">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Success Rate
          </CardTitle>
          <Calendar className="text-muted-foreground size-4" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {isLoading ? (
              <span className="animate-pulse">Loading...</span>
            ) : (
              calculateSuccessRate()
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            Non-missed calls
          </p>
        </CardContent>
      </Card>
      
      <Card className="min-w-[200px] flex-1">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Cost
          </CardTitle>
          <DollarSign className="text-muted-foreground size-4" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {isLoading ? (
              <span className="animate-pulse">Loading...</span>
            ) : (
              calculateTotalCost()
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            Total cost of all calls
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
