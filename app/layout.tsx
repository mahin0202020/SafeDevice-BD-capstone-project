import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SafeDevice BD — AI-Assisted Lost & Stolen Device Verification Platform",
  description:
    "Verify second-hand phones, laptops, and electronics in Bangladesh before buying. IMEI verification, AI-assisted Online GD screening, location-based alerts, and ownership tracking.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
