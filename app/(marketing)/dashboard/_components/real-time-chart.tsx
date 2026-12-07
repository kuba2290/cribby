"use client"

import * as React from "react"
import { useEffect, useState } from "react"
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { format, isWithinInterval, parseISO } from "date-fns"
import { useCallMetrics } from "@/hooks/useCallMetrics"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card"

import { useDateRange } from "./date-range-context"

type DailyCallData = {
  date: string;
  displayDate: string;
  incoming: number;
  outgoing: number;
  missed: number;
  total: number;
}

export function RealTimeCallVolumeChart() {
  const [chartData, setChartData] = useState<DailyCallData[]>([]);
  const { dateRange } = useDateRange();
  
  // Use our secure API hook instead of direct Supabase access
  const { 
    data: callMetrics, 
    error, 
    isLoading,
    dataSource 
  } = useCallMetrics({
    startDate: dateRange.from || undefined,
    endDate: dateRange.to || undefined,
    refreshInterval: 100000, // Refresh every 100 seconds
    debug: true // Enable debugging
  });

  // Debug logs
  useEffect(() => {
    console.log('Call metrics data for chart:', callMetrics?.length || 0, 'records', { dataSource });
    if (error) {
      console.error('Call metrics error in chart:', error);
    }
  }, [callMetrics, error, dataSource]);

  // Process call data into daily aggregates for the chart
  useEffect(() => {
    try {
      if (!callMetrics || callMetrics.length === 0) {
        console.log('No call metrics data available, setting empty chart data');
        setChartData([]);
        return;
      }
      
      console.log('Processing call metrics for chart:', callMetrics);
      
      // Create a map to store daily call data
      const dailyData = new Map<string, DailyCallData>();
      
      // Sort calls by date
      const sortedCalls = [...callMetrics].sort((a, b) => {
        const dateA = new Date(a.startTime || a.created_at);
        const dateB = new Date(b.startTime || b.created_at);
        return dateA.getTime() - dateB.getTime();
      });
      
      // Group calls by date and count by type
      sortedCalls.forEach(call => {
        try {
          const callDate = new Date(call.startTime || call.created_at);
          const dateKey = callDate.toISOString().split('T')[0]; // YYYY-MM-DD format
          
          if (!dailyData.has(dateKey)) {
            dailyData.set(dateKey, {
              date: dateKey,
              displayDate: format(callDate, 'MMM dd'),
              incoming: 0,
              outgoing: 0,
              missed: 0,
              total: 0
            });
          }
          
          const dayData = dailyData.get(dateKey)!;
          dayData.total++;
          
          // Default to 'incoming' if callType is missing
          const callType = call.callType || 'incoming';
          
          if (callType === 'incoming') {
            dayData.incoming++;
          } else if (callType === 'outgoing') {
            dayData.outgoing++;
          } else if (callType === 'missed') {
            dayData.missed++;
          } else {
            // For unknown call types, count as incoming
            dayData.incoming++;
          }
        } catch (err) {
          console.error('Error processing call record:', err, call);
        }
      });
      
      // Convert Map to array and sort by date
      const chartDataArray = Array.from(dailyData.values())
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      console.log('Generated chart data:', chartDataArray);
      
      // If no data was processed successfully, create a sample data point
      if (chartDataArray.length === 0 && callMetrics.length > 0) {
        const today = new Date();
        chartDataArray.push({
          date: today.toISOString().split('T')[0],
          displayDate: format(today, 'MMM dd'),
          incoming: 0,
          outgoing: 0,
          missed: 0,
          total: 0
        });
      }
      
      setChartData(chartDataArray);
    } catch (err) {
      console.error('Error processing chart data:', err);
      // Set empty chart data on error
      setChartData([]);
    }
  }, [callMetrics]);

  // Custom tooltip formatter
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-background border rounded-md shadow-md p-3">
          <p className="font-medium">{data.displayDate}</p>
          <p className="text-sm text-blue-500">Incoming: {data.incoming}</p>
          <p className="text-sm text-green-500">Outgoing: {data.outgoing}</p>
          <p className="text-sm text-red-500">Missed: {data.missed}</p>
          <p className="text-sm font-medium mt-1">Total: {data.total}</p>
        </div>
      );
    }
    return null;
  };

  const renderErrorCard = (errorMessage: string) => (
    <Card>
      <CardHeader>
        <CardTitle>Call Volume</CardTitle>
        <CardDescription>Daily call volume by type</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="p-4 bg-red-50 border border-red-200 rounded-md">
          <h2 className="text-lg font-semibold text-red-700">Error</h2>
          <p className="text-red-600">{errorMessage}</p>
          <div className="mt-2 text-sm text-gray-700">
            <p>Possible solutions:</p>
            <ul className="list-disc pl-5 mt-1">
              <li>Check that your Supabase environment variables are correctly set in Vercel</li>
              <li>Verify that NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are properly configured</li>
              <li>Ensure your Supabase database is online and accessible</li>
              <li>Check that the SUPABASE_SERVICE_ROLE_KEY is properly set in your environment variables</li>
              <li>Verify that your API routes are properly deployed and accessible</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (error) {
    return renderErrorCard(error);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Call Volume</CardTitle>
        <CardDescription>
          {dateRange.from && dateRange.to
            ? `Daily call volume from ${format(dateRange.from, 'MMM dd, yyyy')} to ${format(dateRange.to, 'MMM dd, yyyy')}`
            : 'Daily call volume by type'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-80">
            <div className="animate-spin h-8 w-8 border-4 border-blue-500 rounded-full border-t-transparent"></div>
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex items-center justify-center h-80 text-muted-foreground">
            No call data available for the selected date range
          </div>
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                barSize={20}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="displayDate" 
                  padding={{ left: 10, right: 10 }}
                />
                <YAxis allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar 
                  dataKey="incoming" 
                  stackId="a" 
                  fill="#3b82f6" 
                  name="Incoming" 
                />
                <Bar 
                  dataKey="outgoing" 
                  stackId="a" 
                  fill="#22c55e" 
                  name="Outgoing" 
                />
                <Bar 
                  dataKey="missed" 
                  stackId="a" 
                  fill="#ef4444" 
                  name="Missed" 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
