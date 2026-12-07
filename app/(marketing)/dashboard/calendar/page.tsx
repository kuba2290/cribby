"use client"

import dynamic from "next/dynamic"
import React from "react"
// Dynamically import the Demo component with SSR disabled
const Demo = dynamic(
  () => import("../_components/calendar").then(mod => mod.Demo),
  { ssr: false }
)

export default function CalendarPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      <Demo />
    </div>
  )
}
