"use client"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select"
import { DatePickerWithRange } from "@/app/(marketing)/dashboard/_components/datepicker"
import { useDateRange } from "@/app/(marketing)/dashboard/_components/date-range-context"

export function CallHistoryFilters() {
  const { dateRange, setDateRange } = useDateRange();

  const handleResetFilters = () => {
    // Reset date range to last 30 days
    const today = new Date();
    setDateRange({
      from: new Date(today.setDate(today.getDate() - 30)),
      to: new Date()
    });
    
    // You can add more filter reset logic here
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center flex-wrap">
      <DatePickerWithRange className="w-full sm:w-auto" />
      
      <Select defaultValue="all">
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Status</SelectItem>
          <SelectItem value="completed">Completed</SelectItem>
          <SelectItem value="missed">Missed</SelectItem>
          <SelectItem value="voicemail">Voicemail</SelectItem>
        </SelectContent>
      </Select>
      
      <Select defaultValue="all">
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder="Agent" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Agents</SelectItem>
          <SelectItem value="alice">Alice Smith</SelectItem>
          <SelectItem value="bob">Bob Johnson</SelectItem>
        </SelectContent>
      </Select>
      
      <Button 
        variant="outline" 
        className="ml-auto"
        onClick={handleResetFilters}
      >
        Reset Filters
      </Button>
    </div>
  )
}
