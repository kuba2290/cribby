import { ThemeProvider } from "next-themes"
import "../../globals.css" // Adjusted path

export default function AboutLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    // Only wrap your content
    <ThemeProvider forcedTheme="light" attribute="class">
      {children}
    </ThemeProvider>
  )
}
