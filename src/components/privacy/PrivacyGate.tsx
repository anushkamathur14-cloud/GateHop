"use client";

import { useEffect, useState } from "react";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { useJourneyStore } from "@/stores/journey";

export function PrivacyGate() {
  const { privacyAccepted, acceptPrivacy } = useJourneyStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated || privacyAccepted) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
    >
      <Card className="w-full max-w-md animate-fade-up">
        <h2 id="privacy-title" className="font-display text-xl font-semibold">
          Location, simply explained
        </h2>
        <p className="mt-2 text-sm text-slate-700">{brand.privacyBlurb}</p>
        <p className="mt-2 text-sm text-slate-600">
          You can use flight/gate selection, map “I am here,” or optional browser location. The app
          stays useful if you decline location permission.
        </p>
        <div className="mt-4 flex gap-2">
          <Button className="flex-1" onClick={acceptPrivacy}>
            Continue
          </Button>
          <Button variant="outline" className="flex-1" asChild>
            <a href="/privacy">Privacy center</a>
          </Button>
        </div>
      </Card>
    </div>
  );
}
