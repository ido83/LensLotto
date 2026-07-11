import type { Metadata } from "next";
import { Baloo_2, Rubik } from "next/font/google";
import "./globals.css";

const display = Baloo_2({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-display" });
const body = Rubik({ subsets: ["latin", "hebrew"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Lotto Lab · לוטו",
  description: "Israeli Lotto number generator with real draw statistics",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} font-body`}>{children}</body>
    </html>
  );
}
