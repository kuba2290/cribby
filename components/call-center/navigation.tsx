// components/call-center/navigation.tsx
import Link from "next/link"

export function CallCenterNavigation() {
  return (
    <nav className="bg-card w-64 border-r p-4">
      <div className="space-y-2">
        <Link
          href="/call-center/call-history"
          className="hover:bg-muted block rounded-lg px-4 py-2"
        >
          Call History
        </Link>
        <Link
          href="/call-center/call-transcript"
          className="hover:bg-muted block rounded-lg px-4 py-2"
        >
          Call Transcript
        </Link>
      </div>
    </nav>
  )
}
