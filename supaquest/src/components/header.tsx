import Link from "next/link";
import type { ReactNode } from "react";
import { Sprite } from "./pixel/sprite";

export function Header({ right }: { right?: ReactNode }) {
  return (
    <header className="mx-auto flex h-20 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
      <Link href="/" className="flex min-h-11 items-center gap-3 text-ink no-underline">
        <Sprite name="key" scale={3} />
        <span className="text-2xl font-bold tracking-wide">
          Supa<span className="text-primary">Quest</span>
        </span>
      </Link>
      {right}
    </header>
  );
}
