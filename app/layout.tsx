import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "@/components/ui/toaster";
import { Providers } from "@/components/utilities/providers";
import { TailwindIndicator } from "@/components/utilities/tailwind-indicator";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Cribby — Your Lekki stay, found by voice",
    description: "Meet Nneka, a voice-first concierge for beautiful serviced apartments in Lekki, Lagos.",
    openGraph: {
      title: "Cribby — Your Lekki stay, found by voice",
      description: "Browse beautiful serviced apartments in Lekki with Nneka, your voice concierge."
    }
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const appContent = (
    <Providers>
      {children}
      <TailwindIndicator />
      <Toaster />
    </Providers>
  );

  return (
    <html lang="en-NG" suppressHydrationWarning>
      <head>
        <link rel="shortcut icon" href="/images/image.png" />
      </head>
      <body
        className={cn(
          "bg-background mx-auto min-h-screen w-full scroll-smooth antialiased",
          inter.className
        )}
      >
        {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
          <ClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}>
            {appContent}
          </ClerkProvider>
        ) : appContent}
      </body>
    </html>
  );
}
