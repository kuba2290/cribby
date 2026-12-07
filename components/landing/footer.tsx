/*
This server component provides the footer for the app.
*/
"use client"
import { Twitter, Instagram, Linkedin} from "lucide-react"
import Link from "next/link"
import { useSelectedLayoutSegments } from "next/navigation"
export function Footer() {
  const segments = useSelectedLayoutSegments()
  if (segments.includes("/dashboard")) {
    return null
  }
  return (
    <footer className="border-t bg-gradient-to-r from-rose-100 to-teal-100">
      <div className="container mx-auto max-w-7xl px-4 py-12 md:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4 text-center">
          <div className="space-y-4">
            <h3 className="text-lg font-bold">Company</h3>
            <div className="flex flex-col gap-2">
              <Link
                href="/about"
                className="text-muted-foreground hover:text-foreground transition"
              >
                About
              </Link>
              <Link
                href="https://cribblrai.substack.com/publish/home"
                className="text-muted-foreground hover:text-foreground transition"
              >
                Blog
              </Link>
              {/* Careers link is hashed out */}
              {/* <Link
                href="/careers"
                className="text-muted-foreground hover:text-foreground transition"
              >
                Careers
              </Link> */}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold">Product</h3>
            <div className="flex flex-col gap-2">
              <Link
                href="/features"
                className="text-muted-foreground hover:text-foreground transition"
              >
                Features
              </Link>
              <Link
                href="/contact"
                className="text-muted-foreground hover:text-foreground transition"
              >
                Contact
              </Link>
              
              {/*<Link
                href="/pricing"
                className="text-muted-foreground hover:text-foreground transition"
              >
                Pricing
              </Link>
              {/*<Link
                href="/docs"
                className="text-muted-foreground hover:text-foreground transition"
              >
                Documentation
              </Link>*/}
            </div>
          </div>

          {/*<div className="space-y-4">
            <h3 className="text-lg font-bold">Resources</h3>
            <div className="flex flex-col gap-2">
              <Link
                href="/support"
                className="text-muted-foreground hover:text-foreground transition"
              >
                Support
              </Link>
              <Link
                href="/terms"
                className="text-muted-foreground hover:text-foreground transition"
              >
                Terms
              </Link>
              <Link
                href="/privacy"
                className="text-muted-foreground hover:text-foreground transition"
              >
                Privacy
              </Link>
            </div>
          </div>*/}

          <div className="space-y-4">
            <h3 className="text-lg font-bold">Social</h3>
            <div className="flex justify-center gap-4">
              <Link
                href="https://www.instagram.com/cribblrai_1"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Instagram className="text-muted-foreground hover:text-foreground size-6 transition" />
              </Link>
              <Link
                href="https://x.com/cribblrAI"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Twitter className="text-muted-foreground hover:text-foreground size-6 transition" />
              </Link>
              <Link
                href="https://www.linkedin.com/company/cribblr-ai/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Linkedin className="text-muted-foreground hover:text-foreground size-6 transition" />
              </Link>
            </div>
          </div>
        </div>

        <div className="text-muted-foreground mt-12 pt-8 text-center">
          <p>
            &copy; {new Date().getFullYear()} CribblrAI. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
