import Account from "./Account";
import Link from "next/link";

export default function Navbar() {
  return (
    <nav aria-label="主导航" className="border-b border-ink/15">
      <div className="mx-auto flex h-17 max-w-6xl items-center justify-between px-5 sm:h-20 sm:px-8">
        <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-tight sm:text-2xl">
          <span className="grid size-9 place-items-center rounded-xl bg-grape text-lime-pop">
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" />
            </svg>
          </span>
          MiniGameHub
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-3 text-sm font-bold"><Link href="/profile">个人中心</Link><Account /></div>
      </div>
    </nav>
  );
}
