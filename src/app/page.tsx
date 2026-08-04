"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, Card, ErrorState, Label, LoadingState } from "@/components/ui/primitives";
import { useJourneyStore } from "@/stores/journey";
import type { AirportCode, ArrivalMode, NormalizedFlight, SecurityPreference } from "@/domain/schemas";
import { PrivacyGate } from "@/components/privacy/PrivacyGate";

const AIRPORTS: { code: AirportCode; name: string; city: string }[] = [
  { code: "SEA", name: "Seattle–Tacoma", city: "Seattle" },
  { code: "ORD", name: "O’Hare", city: "Chicago" },
  { code: "ATL", name: "Hartsfield–Jackson", city: "Atlanta" },
];

const ARRIVAL: { id: ArrivalMode; label: string }[] = [
  { id: "public_transit", label: "Public transit" },
  { id: "rideshare", label: "Rideshare / taxi" },
  { id: "dropoff", label: "Drop-off" },
  { id: "parking", label: "Parking" },
  { id: "already_inside", label: "Already inside" },
];

const SECURITY: { id: SecurityPreference; label: string }[] = [
  { id: "standard", label: "Standard" },
  { id: "precheck", label: "PreCheck" },
  { id: "clear", label: "CLEAR" },
  { id: "accessible", label: "Step-free" },
];

export default function HomePage() {
  const router = useRouter();
  const store = useJourneyStore();
  const [airlineCode, setAirlineCode] = useState("AS");
  const [flightNumber, setFlightNumber] = useState("102");
  const [departureDate, setDepartureDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [airport, setAirport] = useState<AirportCode>("SEA");
  const [demoFlights, setDemoFlights] = useState<NormalizedFlight[]>([]);
  const [fact, setFact] = useState<{ headline: string; factText: string; sourceName: string } | null>(
    null,
  );
  const [step, setStep] = useState<"lookup" | "prefs">("lookup");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [foundFlight, setFoundFlight] = useState<NormalizedFlight | null>(null);
  const [flightsLoading, setFlightsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setFlightsLoading(true);
    fetch(`/api/flights/demo?origin=${airport}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setDemoFlights(d.flights ?? []);
      })
      .catch(() => {
        if (!cancelled) setDemoFlights([]);
      })
      .finally(() => {
        if (!cancelled) setFlightsLoading(false);
      });
    fetch(`/api/airports?airport=${airport}`)
      .then((r) => r.json())
      .then((d) => {
        const facts = d.facts ?? [];
        if (!cancelled && facts.length) {
          setFact(facts[Math.floor(Math.random() * facts.length)]);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [airport]);

  const recent = useMemo(() => demoFlights.slice(0, 6), [demoFlights]);
  const selectedAirport = AIRPORTS.find((a) => a.code === airport)!;

  async function findFlight() {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        airlineCode,
        flightNumber,
        departureDate,
        origin: airport,
      });
      const res = await fetch(`/api/flights?${qs}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Flight not found");
      setFoundFlight(data.flight);
      store.setFlight(data.flight);
      store.setAirport(data.flight.origin);
      setStep("prefs");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function continueWithoutFlight() {
    store.setFlight(null);
    store.setAirport(airport);
    setFoundFlight(null);
    setStep("prefs");
  }

  async function buildPlan() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/journey/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          airportCode: store.airportCode ?? airport,
          flight: foundFlight ?? store.flight,
          arrivalMode: store.arrivalMode,
          securityPreference: store.securityPreference,
          manualGate: store.manualGate || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error("Could not plan journey");
      store.setPlan(data.plan);
      router.push("/trip");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Planning failed");
    } finally {
      setLoading(false);
    }
  }

  function pickDemoFlight(f: NormalizedFlight) {
    setAirlineCode(f.airlineCode);
    setFlightNumber(f.flightNumber);
    setFoundFlight(f);
    store.setFlight(f);
    store.setAirport(f.origin);
    setStep("prefs");
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <PrivacyGate />

      <section className="pt-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
          Airport companion
        </p>
        <h1 className="mt-1 font-display text-4xl font-semibold leading-none tracking-tight md:text-5xl">
          {brand.name}
        </h1>
        <p className="mt-3 max-w-md text-base leading-relaxed text-[var(--muted)]">
          {brand.tagline}
        </p>
      </section>

      {step === "lookup" ? (
        <>
          <Card className="flex flex-col gap-5 p-5">
            <div>
              <Label>Airport</Label>
              <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Airport">
                {AIRPORTS.map((a) => (
                  <button
                    key={a.code}
                    type="button"
                    onClick={() => {
                      setAirport(a.code);
                      store.setAirport(a.code);
                    }}
                    className={`min-h-14 rounded-xl border px-2 py-2 text-center transition ${
                      airport === a.code
                        ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                        : "border-[var(--line)] bg-white text-[var(--foreground)] hover:border-slate-400"
                    }`}
                    aria-pressed={airport === a.code}
                  >
                    <span className="block text-base font-bold">{a.code}</span>
                    <span
                      className={`block text-[11px] ${
                        airport === a.code ? "text-white/85" : "text-[var(--muted)]"
                      }`}
                    >
                      {a.city}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="airline">Airline</Label>
                <Input
                  id="airline"
                  value={airlineCode}
                  onChange={(e) => setAirlineCode(e.target.value.toUpperCase())}
                  maxLength={3}
                  placeholder="AS"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="flight">Flight #</Label>
                <Input
                  id="flight"
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value)}
                  placeholder="102"
                  inputMode="numeric"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
              />
            </div>

            {error && <ErrorState title="Could not find flight" description={error} />}

            {loading ? (
              <LoadingState label="Looking up flight…" />
            ) : (
              <div className="flex flex-col gap-2">
                <Button onClick={findFlight} className="w-full" size="lg">
                  Find my flight
                </Button>
                <Button variant="outline" onClick={continueWithoutFlight} className="w-full">
                  Continue without a flight
                </Button>
              </div>
            )}
          </Card>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold">Try a demo flight</h2>
              <Badge tone="demo">Demo</Badge>
            </div>
            <p className="text-sm text-[var(--muted)]">
              Tap one at {selectedAirport.code} to skip typing. Includes delays, gate changes, and
              boarding soon.
            </p>
            {flightsLoading ? (
              <LoadingState label="Loading demo flights…" />
            ) : (
              <ul className="flex flex-col gap-2">
                {recent.map((f) => (
                  <li key={f.providerFlightId}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-white px-4 py-3.5 text-left transition hover:border-[var(--brand)]"
                      onClick={() => pickDemoFlight(f)}
                    >
                      <span>
                        <span className="block font-semibold text-[var(--brand-deep)]">
                          {f.airlineCode}
                          {f.flightNumber}
                          <span className="font-normal text-[var(--muted)]"> → {f.destination}</span>
                        </span>
                        <span className="mt-0.5 block text-sm text-[var(--muted)]">
                          Gate {f.gate ?? "—"} · {f.status.replaceAll("_", " ")}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-[var(--brand)]">Use</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <Card className="flex flex-col gap-5 p-5">
          <div>
            <button
              type="button"
              className="text-sm font-semibold text-[var(--brand)]"
              onClick={() => setStep("lookup")}
            >
              ← Back
            </button>
            <h2 className="mt-2 font-display text-2xl font-semibold">Finish setup</h2>
            <p className="text-sm text-[var(--muted)]">{selectedAirport.name}</p>
          </div>

          {foundFlight || store.flight ? (
            <div className="rounded-xl border border-[var(--line)] bg-slate-50 p-4">
              <div className="flex items-center gap-2">
                <p className="text-xl font-semibold text-[var(--brand-deep)]">
                  {(foundFlight ?? store.flight)!.airlineCode}
                  {(foundFlight ?? store.flight)!.flightNumber}
                </p>
                <Badge tone="demo">Demo</Badge>
              </div>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Gate {(foundFlight ?? store.flight)!.gate ?? "TBD"} ·{" "}
                {(foundFlight ?? store.flight)!.status.replaceAll("_", " ")}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Label htmlFor="gate">Your gate</Label>
              <Input
                id="gate"
                placeholder="e.g. B8"
                value={store.manualGate}
                onChange={(e) => store.setManualGate(e.target.value.toUpperCase())}
              />
            </div>
          )}

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-[var(--brand-deep)]">
              How are you arriving?
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ARRIVAL.map((a) => (
                <label
                  key={a.id}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 ${
                    store.arrivalMode === a.id
                      ? "border-[var(--brand)] bg-sky-50"
                      : "border-[var(--line)] bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="arrival"
                    className="accent-[var(--brand)]"
                    checked={store.arrivalMode === a.id}
                    onChange={() => store.setArrivalMode(a.id)}
                  />
                  <span className="text-sm font-medium">{a.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-[var(--brand-deep)]">
              Security
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {SECURITY.map((s) => (
                <label
                  key={s.id}
                  className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-3 ${
                    store.securityPreference === s.id
                      ? "border-[var(--brand)] bg-sky-50"
                      : "border-[var(--line)] bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="security"
                    className="accent-[var(--brand)]"
                    checked={store.securityPreference === s.id}
                    onChange={() => store.setSecurityPreference(s.id)}
                  />
                  <span className="text-sm font-medium">{s.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && <ErrorState title="Planning error" description={error} />}
          <Button onClick={buildPlan} size="lg" className="w-full" disabled={loading}>
            {loading ? "Calculating…" : "See my trip"}
          </Button>
        </Card>
      )}

      {step === "lookup" && fact && (
        <Card className="border-teal-200 bg-teal-50/80 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-900">
            {brand.copy.factHome}
          </p>
          <p className="mt-2 font-display text-lg font-semibold text-[var(--brand-deep)]">
            {fact.headline}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{fact.factText}</p>
          <p className="mt-2 text-xs text-[var(--muted)]">Source: {fact.sourceName}</p>
        </Card>
      )}
    </div>
  );
}
