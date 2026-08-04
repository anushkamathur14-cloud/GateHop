"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AirportCode,
  ArrivalMode,
  NormalizedFlight,
  SecurityPreference,
} from "@/domain/schemas";
import type { JourneyPlan } from "@/lib/journey/plan";

type JourneyState = {
  airportCode: AirportCode | null;
  flight: NormalizedFlight | null;
  arrivalMode: ArrivalMode;
  securityPreference: SecurityPreference;
  manualGate: string;
  plan: JourneyPlan | null;
  privacyAccepted: boolean;
  personalizedDisabled: boolean;
  sessionId: string;
  locationMode: "flight" | "manual" | "browser" | "qr" | "map";
  zoneId: string | null;
  setAirport: (code: AirportCode) => void;
  setFlight: (flight: NormalizedFlight | null) => void;
  setArrivalMode: (mode: ArrivalMode) => void;
  setSecurityPreference: (pref: SecurityPreference) => void;
  setManualGate: (gate: string) => void;
  setPlan: (plan: JourneyPlan | null) => void;
  acceptPrivacy: () => void;
  setPersonalizedDisabled: (v: boolean) => void;
  setLocationMode: (mode: JourneyState["locationMode"], zoneId?: string) => void;
  reset: () => void;
};

function makeSessionId() {
  return `sess_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
}

export const useJourneyStore = create<JourneyState>()(
  persist(
    (set) => ({
      airportCode: null,
      flight: null,
      arrivalMode: "public_transit",
      securityPreference: "standard",
      manualGate: "",
      plan: null,
      privacyAccepted: false,
      personalizedDisabled: false,
      sessionId: makeSessionId(),
      locationMode: "flight",
      zoneId: null,
      setAirport: (code) => set({ airportCode: code }),
      setFlight: (flight) => set(flight ? { flight, airportCode: flight.origin } : { flight: null }),
      setArrivalMode: (arrivalMode) => set({ arrivalMode }),
      setSecurityPreference: (securityPreference) => set({ securityPreference }),
      setManualGate: (manualGate) => set({ manualGate }),
      setPlan: (plan) => set({ plan }),
      acceptPrivacy: () => set({ privacyAccepted: true }),
      setPersonalizedDisabled: (personalizedDisabled) => set({ personalizedDisabled }),
      setLocationMode: (locationMode, zoneId) => set({ locationMode, zoneId: zoneId ?? null }),
      reset: () =>
        set({
          airportCode: null,
          flight: null,
          plan: null,
          manualGate: "",
          arrivalMode: "public_transit",
          securityPreference: "standard",
        }),
    }),
    {
      name: "gatehop-journey",
      partialize: (s) => ({
        airportCode: s.airportCode,
        flight: s.flight,
        arrivalMode: s.arrivalMode,
        securityPreference: s.securityPreference,
        manualGate: s.manualGate,
        privacyAccepted: s.privacyAccepted,
        personalizedDisabled: s.personalizedDisabled,
        sessionId: s.sessionId,
        locationMode: s.locationMode,
        zoneId: s.zoneId,
      }),
    },
  ),
);
