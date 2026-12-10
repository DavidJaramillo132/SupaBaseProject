import Link from "next/link";
import type { ReactNode } from "react";

export function Header({ right }: { right?: ReactNode }) {
  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
      <Link href="/" className="flex min-h-11 items-center gap-2.5 text-ink no-underline">
        <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M18 3 6 19h10l-2 10 12-16H16l2-10Z" fill="var(--color-primary)" />
        </svg>
        <span className="text-lg font-medium tracking-tight">SupaQuest</span>
      </Link>
      {right}
    </header>
  );
}
