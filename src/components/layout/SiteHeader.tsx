"use client";

import Link from "next/link";
import { brand } from "@/config/brand";
import { usePersonaStore } from "@/stores/persona";
import { DEMO_PERSONAS } from "@/config/personas";

export function SiteHeader() {
  const personaId = usePersonaStore((s) => s.personaId);
  const persona = DEMO_PERSONAS.find((p) => p.id === personaId) ?? DEMO_PERSONAS[0];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4 md:max-w-3xl">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight text-[var(--brand-deep)]"
        >
          {brand.name}
        </Link>
        <nav className="flex items-center gap-1 text-sm font-semibold" aria-label="Primary">
          <Link
            href="/trip"
            className="inline-flex min-h-10 items-center rounded-lg px-3 text-[var(--foreground)] hover:bg-slate-100"
          >
            Trip
          </Link>
          <Link
            href="/explore"
            className="inline-flex min-h-10 items-center rounded-lg px-3 text-[var(--foreground)] hover:bg-slate-100"
          >
            Explore
          </Link>
          <Link
            href="/demo"
            className="inline-flex min-h-10 items-center rounded-lg bg-slate-100 px-3 text-[var(--brand-deep)]"
          >
            {persona.shortLabel}
          </Link>
        </nav>
      </div>
    </header>
  );
}
