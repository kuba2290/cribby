"use client"

import { useRef, useState } from "react"
import { EmptyState } from "@/components/ui/empty-state"
import {
  FileText,
  Link,
  Files,
} from "lucide-react"

export function EmptyStateDefault() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadStatus, setUploadStatus] = useState<string>("")

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      const file = files[0]

      // File upload logic removed as per instructions.
      // You can implement your own upload logic here or leave this as a placeholder.
      setUploadStatus("Upload logic not implemented.")
    }
  }

  return (
    <>
      <EmptyState
        title="No KnowledgeBase Created"
        description="You can create a new template to add in your pages."
        icons={[FileText, Link, Files]}
        action={{
          label: "Upload KnowledgeBase",
          onClick: handleUploadClick
        }}
      />
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden" // Hide the input element
        aria-label="Upload KnowledgeBase"
        // Optional: add accept attribute to restrict file types (e.g. accept=".pdf,.doc,.docx")
      />
      {uploadStatus && (
        <div className="mt-4 text-center">
          <p>{uploadStatus}</p>
        </div>
      )}
    </>
  )
}
export default {
  EmptyStateDefault,
}