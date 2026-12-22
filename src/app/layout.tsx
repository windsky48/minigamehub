import type { Metadata } from "next";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import { homeDescription, homeTitle } from "@/lib/metadata";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: homeTitle, template: "%s · MiniGameHub" },
  description: homeDescription,
  icons: { icon: "data:," },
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
              <a href="/privacy-policy" className="hover:text-ink">隐私政策</a>
              <a href="/terms" className="hover:text-ink">用户协议</a>
              <a href="/cookie-policy" className="hover:text-ink">Cookie 协议</a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
