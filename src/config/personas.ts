import type { UserRole } from "@/domain/schemas";

export type PersonaId = "guest" | "traveler" | "partner" | "moderator";

export type DemoPersona = {
  id: PersonaId;
  label: string;
  shortLabel: string;
  role: UserRole | "guest";
  description: string;
  href: string;
  cta: string;
};

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: "guest",
    label: "Guest traveler",
    shortLabel: "Guest",
    role: "guest",
    description: "No account. Look up a flight, navigate the terminal, and explore places on your route.",
    href: "/",
    cta: "Start as guest",
  },
  {
    id: "traveler",
    label: "Registered traveler",
    shortLabel: "Traveler",
    role: "registered_traveler",
    description: "Saved trips, dietary prefs, bookmarks, and personalized-offer controls.",
    href: "/",
    cta: "Demo as traveler",
  },
  {
    id: "partner",
    label: "Retail partner",
    shortLabel: "Partner",
    role: "retail_partner",
    description: "Manage locations, build campaigns, and view privacy-safe analytics.",
    href: "/partner",
    cta: "Open partner demo",
  },
  {
    id: "moderator",
    label: "Airport moderator",
    shortLabel: "Moderator",
    role: "moderator",
    description: "Review community reports, publish facts, and update security waits.",
    href: "/admin/reports",
    cta: "Open moderator demo",
  },
];

export function getPersona(id: PersonaId): DemoPersona {
  return DEMO_PERSONAS.find((p) => p.id === id) ?? DEMO_PERSONAS[0];
}
