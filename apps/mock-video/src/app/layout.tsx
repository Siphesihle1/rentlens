import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "RentTok (mock) — Apartment tours, short and vertical",
    template: "%s · RentTok (mock)",
  },
  description:
    "Mock TikTok-style short-video app featuring vertical apartment-tour videos for the RentLens buildathon. Some tours match property-portal listings; others are video-only.",
};

export const viewport: Viewport = {
  themeColor: "#08080b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <body className="h-full bg-[#08080b] text-white antialiased">{children}</body>
    </html>
  );
}
