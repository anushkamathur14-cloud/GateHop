"use client";

import { useEffect, useState } from "react";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { useJourneyStore } from "@/stores/journey";

/** Compact first-visit notice — does not block the whole screen after a beat. */
export function PrivacyGate() {
  const { privacyAccepted, acceptPrivacy } = useJourneyStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated || privacyAccepted) return null;

  return (
    <div
      role="region"
      aria-label="Privacy notice"
      className="mb-4 rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm"
    >
      <p className="text-sm font-semibold text-[var(--brand-deep)]">Privacy, quickly</p>
      <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{brand.privacyBlurb}</p>
      <div className="mt-3 flex gap-2">
        <Button size="sm" onClick={acceptPrivacy}>
          Got it
        </Button>
        <Button size="sm" variant="outline" asChild>
          <a href="/privacy">Details</a>
        </Button>
      </div>
    </div>
  );
}
