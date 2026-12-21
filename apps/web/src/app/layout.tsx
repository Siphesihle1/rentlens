import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/manrope";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ToastProvider } from "@/lib/toast";

export const metadata: Metadata = {
  title: {
    default: "RentLens — Rent with your eyes wide open",
    template: "%s · RentLens",
  },
  description:
    "RentLens is a South African tenant-side rental assistant. Describe what you need, get a structured search profile that separates must-haves from nice-to-haves, and never lose sight of a dealbreaker.",
};

export const viewport: Viewport = {
  themeColor: "#123a2c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <body className="min-h-screen bg-paper text-ink antialiased">
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
