"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable
} from "@tanstack/react-table";
import { useEffect, useState } from "react";
import { isWithinInterval } from "date-fns";
import { useDateRange } from "./date-range-context";
import { useCallMetrics, type CallMetric } from "@/hooks/useCallMetrics";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const columns: ColumnDef<CallMetric>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={value => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={value => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false
  },
  {
    header: "Date & Time",
    accessorFn: row => new Date(row.startTime || row.created_at).toISOString(),
    cell: ({ row }) => {
      const date = new Date(row.original.startTime || row.original.created_at);
      return <div>{date.toLocaleString()}</div>;
    }
  },
  {
    header: "Customer Number",
    accessorKey: "customerNumber",
    cell: ({ row }) => <div>{row.original.customerNumber}</div>
  },
  {
    header: "Duration",
    accessorKey: "duration",
    cell: ({ row }) => {
      const duration = row.original.duration || 0;
      const minutes = Math.floor(duration / 60);
      const seconds = Math.floor(duration % 60);
      return <div>{`${minutes}m ${seconds}s`}</div>;
    }
  },
  {
    header: "Call Type",
    accessorKey: "callType",
    cell: ({ row }) => {
      const callType = row.original.callType;
      return (
        <Badge
          className={cn(
            "capitalize",
            callType === "incoming" && "bg-blue-100 text-blue-800 hover:bg-blue-100",
            callType === "outgoing" && "bg-green-100 text-green-800 hover:bg-green-100",
            callType === "missed" && "bg-red-100 text-red-800 hover:bg-red-100"
          )}
        >
          {callType}
        </Badge>
      );
    }
  },
  {
    header: "Call Cost",
    accessorKey: "callCost",
    cell: ({ row }) => {
      const cost = row.original.callCost || 0;
      return (
        <div>
          {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cost)}
        </div>
      );
    }
  },
  {
    header: "Interest Level",
    accessorKey: "sentiment",
    cell: ({ row }) => {
      const sentiment = row.original.sentiment;

      if (sentiment === null || sentiment === undefined) {
        return <div className="text-muted-foreground text-sm">Not available</div>;
      }

      const numericSentiment = Number(sentiment);
      let badgeClass = "bg-gray-100 text-gray-800";
      let label = "Unknown";

      switch (numericSentiment) {
        case 5:
          badgeClass = "bg-green-200 text-green-800";
          label = "Ready to Buy";
          break;
        case 4:
          badgeClass = "bg-green-100 text-green-700";
          label = "Serious Inquiry";
          break;
        case 3:
          badgeClass = "bg-yellow-100 text-yellow-800";
          label = "Exploring Options";
          break;
        case 2:
          badgeClass = "bg-orange-100 text-orange-800";
          label = "Initial Research";
          break;
        case 1:
          badgeClass = "bg-red-100 text-red-800";
          label = "Casual Inquiry";
          break;
        case 0:
          badgeClass = "bg-gray-200 text-gray-800";
          label = "No Follow-Up Needed";
          break;
        default:
          badgeClass = "bg-gray-100 text-gray-600";
          label = "Not Available";
      }

      return <Badge variant="outline" className={badgeClass}>{label}</Badge>;
    }
  },
  {
    header: "Summary",
    accessorKey: "summary",
    cell: ({ row }) => {
      const summary = row.original.summary;

      if (!summary)
        return <div className="text-muted-foreground text-sm">Not available</div>;

      return (
        <div className="max-w-[700px] whitespace-normal break-words">
          {summary}
        </div>
      );
    }
  }
];

export default function CallDataTable() {
  const [data, setData] = useState<CallMetric[]>([]);
  const { dateRange } = useDateRange();

  // Pagination state for TanStack Table
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10
  });
  
  const {
    data: callMetrics,
    error,
    isLoading,
    dataSource
  } = useCallMetrics({
    startDate: dateRange.from || undefined,
    endDate: dateRange.to || undefined,
    refreshInterval: 300000,
    debug: true
  });
  
  useEffect(() => {
    console.log('Call data table:', callMetrics?.length || 0, 'records', { dataSource });

    if (error) {
      console.error('Call data table error:', error);
    }
  }, [callMetrics, error, dataSource]);

  useEffect(() => {
    if (!callMetrics?.length) {
      setData([]);
      return;
    }

    if (!dateRange.from || !dateRange.to) {
      setData(callMetrics);
      return;
    }

    const filteredCalls = callMetrics.filter(call => {
      const callDate = new Date(call.startTime || call.created_at);
      const from = dateRange.from;
      const to = dateRange.to;

      if (from instanceof Date && to instanceof Date) {
        try {
          return isWithinInterval(callDate, { start: from, end: to });
        } catch (error) {
          console.error('Error filtering by date:', error);
          return true;
        }
      }

      return true;
    });

    setData(filteredCalls);
  }, [callMetrics, dateRange]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: setPagination,
    state: {
      pagination,
    },
  });

  const totalDuration = data.reduce((sum, call) => sum + (call.duration || 0), 0);
  const totalCost = data.reduce((sum, call) => sum + (call.callCost || 0), 0);
  const incomingCount = data.filter(call => call.callType === 'incoming').length;
  const outgoingCount = data.filter(call => call.callType === 'outgoing').length;
  const missedCount = data.filter(call => call.callType === 'missed').length;

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  };

  const renderErrorMessage = () => (
    <div className="p-4 bg-red-50 border border-red-200 rounded-md">
      <h2 className="text-lg font-semibold text-red-700">Error</h2>
      <p className="text-red-600">{error}</p>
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
  );

  if (error) {
    return renderErrorMessage();
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map(headerGroup => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {isLoading && data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                <div className="flex justify-center items-center h-full">
                  <div className="animate-spin h-6 w-6 border-4 border-blue-500 rounded-full border-t-transparent"></div>
                </div>
              </TableCell>
            </TableRow>
          ) : table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map(row => (
              <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                {row.getVisibleCells().map(cell => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                No results found in the selected date range.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
        <TableFooter className="bg-muted/50">
        </TableFooter>
      </Table>

      {/* Pagination Controls Below the Table */}
      <div className="flex items-center justify-between px-4 py-2 border-t">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <p className="text-sm font-medium">Rows per page</p>
            <Select
              value={`${table.getState().pagination.pageSize}`}
              onValueChange={(value) => {
                table.setPageSize(Number(value));
              }}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={table.getState().pagination.pageSize} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 40, 50].map((pageSize) => (
                  <SelectItem key={pageSize} value={`${pageSize}`}>
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="text-sm text-muted-foreground">
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
