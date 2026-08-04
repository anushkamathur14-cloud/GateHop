"use client";

import { useRouter } from "next/navigation";
import { brand } from "@/config/brand";
import { DEMO_PERSONAS, type PersonaId } from "@/config/personas";
import { usePersonaStore } from "@/stores/persona";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import { Plane, Shield, Store, UserRound } from "lucide-react";

const icons = {
  guest: UserRound,
  traveler: Plane,
  partner: Store,
  moderator: Shield,
} as const;

export default function DemoPersonasPage() {
  const router = useRouter();
  const { personaId, setPersona } = usePersonaStore();

  function choose(id: PersonaId) {
    const persona = DEMO_PERSONAS.find((p) => p.id === id)!;
    setPersona(id);
    router.push(persona.href);
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <div>
        <Badge tone="demo">Demo mode</Badge>
        <h1 className="mt-2 font-display text-3xl font-semibold text-sky-950">
          Choose a persona
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Switch roles instantly for walkthroughs—no passwords. {brand.name} still works as a guest
          traveler without picking anything.
        </p>
      </div>

      <div className="grid gap-3">
        {DEMO_PERSONAS.map((persona) => {
          const Icon = icons[persona.id];
          const active = personaId === persona.id;
          return (
            <Card
              key={persona.id}
              className={active ? "border-sky-700 ring-2 ring-sky-700/20" : undefined}
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-900">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      {persona.label}
                    </h2>
                    {active && <Badge tone="ok">Active</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{persona.description}</p>
                  <Button
                    className="mt-3 w-full sm:w-auto"
                    variant={active ? "secondary" : "default"}
                    onClick={() => choose(persona.id)}
                  >
                    {persona.cta}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
