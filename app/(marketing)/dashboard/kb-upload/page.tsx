// app/(marketing)/dashboard/kb-upload/page.tsx
"use client"

import React from "react"
import { EmptyStateDefault } from "@/app/(marketing)/dashboard/_components/upload-state"
import DashboardLayout from "../layout"

export default function KBUploadPage() {
  return (
    <DashboardLayout>
      <div className="flex min-h-screen items-center justify-center p-4">
        <EmptyStateDefault />
      </div>
    </DashboardLayout>
  )
}
