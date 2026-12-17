import type { Metadata } from "next";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import { homeDescription, homeTitle } from "@/lib/metadata";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: homeTitle, template: "%s · MiniGameHub" },
  description: homeDescription,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="flex min-h-dvh flex-col bg-paper font-sans text-ink antialiased">
        <Navbar />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-ink/15">
          <p className="mx-auto max-w-6xl px-5 py-6 text-sm text-ink/70 sm:px-8">
            © MiniGameHub
          </p>
        </footer>
      </body>
    </html>
  );
}
