import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Aarav Mehta — Agentic AI Portfolio",
  description:
    "Interactive RAG-powered portfolio representing Aarav Mehta. Explore projects, architecture decisions, and engineering experience in real time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="bg-[#06070b] text-zinc-100 antialiased selection:bg-cyan-500/25 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
