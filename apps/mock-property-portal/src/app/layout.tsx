import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: {
    default: "Rental Property (mock) — Rentals across South Africa",
    template: "%s · Rental Property (mock)",
  },
  description:
    "Mock rentals-only property portal created for the RentLens buildathon so the listing collector has a realistic source to ingest.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <body className="min-h-screen bg-bg text-ink antialiased">
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
