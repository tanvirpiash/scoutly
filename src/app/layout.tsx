import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import { TRPCReactProvider } from "@/trpc/react";
import { brand, brandCssVariables } from "@/lib/brand";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Variable serif for titles and the wordmark; the SOFT/WONK axes give it the hand-set notebook feel.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl =
  process.env.BETTER_AUTH_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  // Absolute base for the Open Graph image (src/app/opengraph-image.png) in link previews.
  metadataBase: new URL(siteUrl),
  title: {
    template: "%s | Scoutly Admin",
    default: "Scoutly - Admin Panel",
  },
  description: "Scoutly: manage field scouts, the leads they refer, and their payouts.",
  applicationName: "Scoutly",
  openGraph: {
    type: "website",
    siteName: "Scoutly",
    title: "Scoutly — Lead referrals & payouts for field scouts",
    description: "Admin panel for field scouts, the property leads they refer, and their payouts. Try the live demo.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: brand.brandStrong };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Brand colours from src/lib/brand.ts, used by the Tailwind tokens in globals.css. */}
        <style>{brandCssVariables()}</style>
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} font-sans antialiased bg-surface`}>
        <TRPCReactProvider>{children}</TRPCReactProvider>
        <Toaster />
      </body>
    </html>
  );
}
