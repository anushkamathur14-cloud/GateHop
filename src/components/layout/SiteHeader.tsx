"use client";

import Link from "next/link";
import { brand } from "@/config/brand";
import { DEMO_PERSONAS } from "@/config/personas";
import { usePersonaStore } from "@/stores/persona";
import { Plane, Users } from "lucide-react";

export function SiteHeader() {
  const personaId = usePersonaStore((s) => s.personaId);
  const setPersona = usePersonaStore((s) => s.setPersona);
  const persona = DEMO_PERSONAS.find((p) => p.id === personaId) ?? DEMO_PERSONAS[0];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/75 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4">
        <Link href="/" className="font-display text-xl font-semibold tracking-tight text-sky-900">
          {brand.name}
        </Link>
        <nav className="flex items-center gap-1" aria-label="Primary">
          <Link
            href="/trip"
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:px-3"
          >
            <Plane className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Trip</span>
          </Link>
          <Link
            href="/explore"
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:px-3"
          >
            Explore
          </Link>
          <label className="sr-only" htmlFor="persona-switch">
            Demo persona
          </label>
          <select
            id="persona-switch"
            aria-label="Demo persona"
            value={personaId}
            onChange={(e) => {
              const id = e.target.value as typeof personaId;
              setPersona(id);
              const next = DEMO_PERSONAS.find((p) => p.id === id);
              if (next && typeof window !== "undefined") {
                window.location.href = next.href;
              }
            }}
            className="max-w-[7.5rem] min-h-10 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800 sm:max-w-none sm:text-sm"
          >
            {DEMO_PERSONAS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.shortLabel}
              </option>
            ))}
          </select>
          <Link
            href="/demo"
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-sky-900 hover:bg-sky-50 sm:px-3"
            aria-label="All demo personas"
            title={`Persona: ${persona.label}`}
          >
            <Users className="h-4 w-4" aria-hidden />
          </Link>
        </nav>
      </div>
    </header>
  );
}
