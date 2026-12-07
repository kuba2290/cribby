"use client";

import React, { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableFooter,
  TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Calendar, CalendarX } from "lucide-react";
import { useCallMetrics } from "@/hooks/useCallMetrics";
import { useDateRange } from "@/app/(marketing)/dashboard/_components/date-range-context";

interface ChatTranscriptProps {
  transcript: string;
}

interface CallMetric {
  id?: string;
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
  appointmentBooked?: boolean;
  [key: string]: any;
}

function ChatTranscript({ transcript }: ChatTranscriptProps) {
  const lines = transcript.split("\n").filter(line => line.trim() !== "");

  const messages = lines.map((line: string) => {
    const colonIndex = line.indexOf(":");
    if (colonIndex === -1) {
      return { speaker: "System", message: line.trim() };
    }
    const speaker = line.slice(0, colonIndex).trim().toLowerCase();
    const message = line.slice(colonIndex + 1).trim();
    return { speaker, message };
  });

  return (
    <div className="flex flex-col gap-3 p-4">
      {messages.map((msg, index) => {
        const isClient = msg.speaker === "user";
        const isSameSpeakerAsPrevious = messages[index - 1]?.speaker === msg.speaker;

        return (
          <div key={index} className={`flex ${isClient ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[75%] rounded-xl p-3 text-sm ${
                isClient
                  ? "bg-blue-500 text-white ml-12 rounded-br-none"
                  : "bg-gray-100 text-gray-900 mr-12 rounded-bl-none"
              } ${isSameSpeakerAsPrevious ? "mt-2" : "mt-1"}`}
            >
              {isSameSpeakerAsPrevious && (
                <div className="text-xs font-medium mb-1 capitalize">
                  {msg.speaker}
                </div>
              )}
              <div className="break-words">{msg.message}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function CallHistoryTable({ type = "all" }: { type?: string }) {
  const { dateRange } = useDateRange();
  const [expandedTranscripts, setExpandedTranscripts] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  const { 
    data: callMetrics, 
    isLoading,
    error,
    dataSource
  } = useCallMetrics({
    startDate: dateRange.from || undefined,
    endDate: dateRange.to || undefined,
    refreshInterval: 300000,
    debug: true
  });

  useEffect(() => {
    console.log('Call metrics data for table:', callMetrics?.length || 0, 'records', { dataSource });
    if (error) {
      console.error('Call metrics error in table:', error);
    }
  }, [callMetrics, error, dataSource]);

  const filteredCalls = (callMetrics?.filter((call: CallMetric) => {
    if (type === "all") return true;
    if (type === "incoming" && call.callType === "incoming") return true;
    if (type === "outgoing" && call.callType === "outgoing") return true;
    if (type === "missed" && call.callType === "missed") return true;
    return false;
  }) || []) as CallMetric[];

  const sortedCalls = [...filteredCalls].sort((a: CallMetric, b: CallMetric) => {
    const dateA = new Date(a.startTime || a.created_at);
    const dateB = new Date(b.startTime || b.created_at);
    return dateB.getTime() - dateA.getTime();
  });

  // Pagination logic
  const totalPages = Math.ceil(sortedCalls.length / itemsPerPage);
  const currentPageData = sortedCalls.slice(
    currentPage * itemsPerPage,
    currentPage * itemsPerPage + itemsPerPage
  );

  const toggleTranscript = (id: string) => {
    setExpandedTranscripts(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const formatDuration = (duration: number) => {
    const minutes = Math.floor(duration / 60);
    const seconds = Math.floor(duration % 60);
    return `${minutes}m ${seconds}s`;
  };

  const getCallTypeBadge = (callType: string) => {
    switch (callType?.toLowerCase()) {
      case "incoming":
        return <Badge className="bg-blue-500">Incoming</Badge>;
      case "outgoing":
        return <Badge className="bg-green-500">Outgoing</Badge>;
      case "missed":
        return <Badge className="bg-red-500">Missed</Badge>;
      case "webcal":
        return <Badge className="bg-purple-500">Web Call</Badge>;
      default:
        return <Badge>{callType || "Unknown"}</Badge>;
    }
  };

  const getDataSourceBadge = () => {
    switch(dataSource as 'api' | 'mock' | 'cache' | 'error') {
      case 'api':
        return <div className="px-2 py-1 text-xs rounded bg-green-100 text-green-800 inline-block">Live Data</div>;
      case 'mock':
        return <div className="px-2 py-1 text-xs rounded bg-yellow-100 text-yellow-800 inline-block">Mock Data</div>;
      case 'cache':
        return <div className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-800 inline-block">Cached Data</div>;
      case 'error':
        return <div className="px-2 py-1 text-xs rounded bg-red-100 text-red-800 inline-block">Error</div>;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date & Time</TableHead>
              <TableHead>Session ID</TableHead>
              <TableHead>Customer Number</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Call Cost</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Appointment</TableHead>
              <TableHead>Dialogue Transcript</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[...Array(5)].map((_, i) => (
              <TableRow key={`skeleton-${i}`}>
                <TableCell colSpan={8} className="h-16">
                  <div className="flex items-center space-x-4">
                    <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border p-4">
        <div className="text-red-500">
          <h3 className="font-medium">Error loading call history</h3>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      {process.env.NODE_ENV !== "production" && (
        <div className="p-2 border-b text-xs flex items-center justify-between">
          <span>Data Source: {getDataSourceBadge()}</span>
          <span>{callMetrics?.length || 0} records</span>
        </div>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date & Time</TableHead>
            <TableHead>Session ID</TableHead>
            <TableHead>Customer Number</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Call Cost</TableHead>
            <TableHead>Duration</TableHead>
            <TableHead>Appointment</TableHead>
            <TableHead>Dialogue Transcript</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {currentPageData.map((call: CallMetric) => {
            const callId = call.sessionId || call.id || call.User_Id;
            const isExpanded = expandedTranscripts[callId] || false;

            return (
              <React.Fragment key={callId}>
                <TableRow>
                  <TableCell>
                    {call.startTime
                      ? new Date(call.startTime).toLocaleString()
                      : new Date(call.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell>{call.sessionId || "-"}</TableCell>
                  <TableCell>{call.customerNumber || "-"}</TableCell>
                  <TableCell>{getCallTypeBadge(call.callType)}</TableCell>
                  <TableCell>${call.callCost?.toFixed(2) || "-"}</TableCell>
                  <TableCell>{formatDuration(call.duration)}</TableCell>
                  <TableCell>
                    {call.appointmentBooked === true ? (
                      <Badge variant="outline" className="bg-green-100 text-green-800 hover:bg-green-100 flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>Booked</span>
                      </Badge>
                    ) : call.appointmentBooked === false ? (
                      <Badge variant="outline" className="bg-gray-100 text-gray-800 hover:bg-gray-100 flex items-center gap-1">
                        <CalendarX className="h-3 w-3" />
                        <span>No Booking</span>
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">Not recorded</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {call.dialogueTranscript ? (
                      <div className="flex items-center">
                        <span className="truncate max-w-[150px] mr-2">
                          {call.dialogueTranscript}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleTranscript(callId)}
                          className="ml-auto"
                        >
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </Button>
                      </div>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                </TableRow>
                {isExpanded && call.dialogueTranscript && (
                  <TableRow className="bg-muted/50">
                    <TableCell colSpan={8} className="p-4">
                      <ChatTranscript transcript={call.dialogueTranscript} />
                    </TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            );
          })}
        </TableBody>
        {/* Table Footer with Pagination Controls */}
        <TableFooter>
          <TableRow>
            <TableCell colSpan={8}>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between p-4">
                {/* Items Per Page Selection */}
                <div className="flex items-center space-x-2 mb-2 md:mb-0">
                  <label htmlFor="itemsPerPage" className="text-sm text-muted-foreground">
                    Items per page:
                  </label>
                  <select
                    id="itemsPerPage"
                    className="border rounded p-1 text-sm"
                    value={itemsPerPage}
                    onChange={(e) => {
                      const newItems = parseInt(e.target.value, 10);
                      setItemsPerPage(newItems);
                      setCurrentPage(0); // Reset to first page if page size changes
                    }}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
                {/* Page Navigation Controls */}
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 0))}
                    disabled={currentPage === 0}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {currentPage + 1} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages - 1))}
                    disabled={currentPage >= totalPages - 1}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
      <div className="flex items-center justify-between p-4">
        <div className="text-sm text-muted-foreground">Total: {sortedCalls.length} calls</div>
        <div className="flex space-x-2">
          <Badge className="bg-blue-500">
            {sortedCalls.filter((c) => c.callType === "incoming").length} incoming
          </Badge>
          <Badge className="bg-green-500">
            {sortedCalls.filter((c) => c.callType === "outgoing").length} outgoing
          </Badge>
          <Badge className="bg-red-500">
            {sortedCalls.filter((c) => c.callType === "missed").length} missed
          </Badge>
        </div>
      </div>
    </div>
  );
}
