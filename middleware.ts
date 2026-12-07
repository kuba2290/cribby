// middleware.ts
import { NextResponse } from "next/server"

export default function middleware(req: Request) {
  // no auth, just continue to every page
  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"]
}
