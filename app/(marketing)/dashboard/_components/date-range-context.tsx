"use client"

import React, { createContext, useContext, useState } from "react"
import { DateRange } from "react-day-picker"
import { addDays } from "date-fns"

// Default date range: last 30 days to today
const defaultDateRange: DateRange = {
  from: addDays(new Date(), -30),
  to: new Date()
}

type DateRangeContextType = {
  dateRange: DateRange
  setDateRange: React.Dispatch<React.SetStateAction<DateRange>>
}

const DateRangeContext = createContext<DateRangeContextType | undefined>(undefined)

export function DateRangeProvider({ children }: { children: React.ReactNode }) {
  const [dateRange, setDateRange] = useState<DateRange>(defaultDateRange)

  return (
    <DateRangeContext.Provider value={{ dateRange, setDateRange }}>
      {children}
    </DateRangeContext.Provider>
  )
}

export function useDateRange() {
  const context = useContext(DateRangeContext)
  if (context === undefined) {
    throw new Error("useDateRange must be used within a DateRangeProvider")
  }
  return context
}
