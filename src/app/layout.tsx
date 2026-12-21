import type { Metadata } from "next";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Link from "next/link";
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
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-6 text-sm text-ink/70 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>© MiniGameHub</p>
            <nav aria-label="法律信息" className="flex flex-wrap gap-x-4 gap-y-2">
              <Link href="/privacy-policy" className="hover:text-ink">隐私政策</Link>
              <Link href="/terms" className="hover:text-ink">用户协议</Link>
              <Link href="/cookie-policy" className="hover:text-ink">Cookie 协议</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
