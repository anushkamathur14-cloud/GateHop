"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, Card, EmptyState, ErrorState, Label, LoadingState } from "@/components/ui/primitives";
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
  { id: "rideshare", label: "Rideshare or taxi" },
  { id: "dropoff", label: "Being dropped off" },
  { id: "parking", label: "Parking" },
  { id: "already_inside", label: "Already inside" },
];

const SECURITY: { id: SecurityPreference; label: string }[] = [
  { id: "standard", label: "Standard security" },
  { id: "precheck", label: "TSA PreCheck" },
  { id: "clear", label: "CLEAR" },
  { id: "accessible", label: "Accessible / step-free" },
];

export default function HomePage() {
  const router = useRouter();
  const store = useJourneyStore();
  const [airlineCode, setAirlineCode] = useState("AS");
  const [flightNumber, setFlightNumber] = useState("102");
  const [departureDate, setDepartureDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [airport, setAirport] = useState<AirportCode>("SEA");
  const [demoFlights, setDemoFlights] = useState<NormalizedFlight[]>([]);
  const [fact, setFact] = useState<{ headline: string; factText: string; sourceName: string } | null>(null);
  const [step, setStep] = useState<"lookup" | "prefs">("lookup");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [foundFlight, setFoundFlight] = useState<NormalizedFlight | null>(null);

  useEffect(() => {
    fetch(`/api/flights/demo?origin=${airport}`)
      .then((r) => r.json())
      .then((d) => setDemoFlights(d.flights ?? []))
      .catch(() => setDemoFlights([]));
    fetch(`/api/airports?airport=${airport}`)
      .then((r) => r.json())
      .then((d) => {
        const facts = d.facts ?? [];
        if (facts.length) setFact(facts[Math.floor(Math.random() * facts.length)]);
      })
      .catch(() => undefined);
  }, [airport]);

  const recent = useMemo(() => demoFlights.slice(0, 4), [demoFlights]);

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

  return (
    <div className="flex flex-col gap-6 animate-fade-up">
      <PrivacyGate />
      <section className="relative overflow-hidden rounded-3xl px-1 pt-2">
        <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight text-sky-950 md:text-5xl">
          {brand.name}
        </h1>
        <p className="mt-3 max-w-md text-base text-slate-700">{brand.tagline}</p>
        <p className="mt-3 text-sm text-slate-600">
          Presenting?{" "}
          <a href="/demo" className="font-semibold text-sky-900 underline underline-offset-2">
            Switch demo personas
          </a>
          —no login required.
        </p>
      </section>

      {step === "lookup" ? (
        <>
          <Card className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="airport">Airport</Label>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Airport selector">
                {AIRPORTS.map((a) => (
                  <button
                    key={a.code}
                    type="button"
                    onClick={() => {
                      setAirport(a.code);
                      store.setAirport(a.code);
                    }}
                    className={`min-h-12 rounded-xl border px-2 text-sm font-semibold ${
                      airport === a.code
                        ? "border-sky-800 bg-sky-800 text-white"
                        : "border-slate-300 bg-white text-slate-800"
                    }`}
                    aria-pressed={airport === a.code}
                  >
                    {a.code}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="airline">Airline code</Label>
                <Input
                  id="airline"
                  value={airlineCode}
                  onChange={(e) => setAirlineCode(e.target.value.toUpperCase())}
                  maxLength={3}
                  aria-label="Airline code"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="flight">Flight number</Label>
                <Input
                  id="flight"
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value)}
                  aria-label="Flight number"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="date">Departure date</Label>
              <Input
                id="date"
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
              />
            </div>
            {error && <ErrorState title="Could not find flight" description={error} />}
            <p className="text-xs text-slate-500">
              Demo mode accepts any airline and flight number. Special scenarios: AS 102 (gate change),
              DL 103 (terminal change), UA 104 (boarding soon).
            </p>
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
            <h2 className="font-display text-xl font-semibold text-slate-900">Airports</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {AIRPORTS.map((a) => (
                <button
                  key={a.code}
                  type="button"
                  onClick={() => {
                    setAirport(a.code);
                    store.setAirport(a.code);
                  }}
                  className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-left transition hover:border-sky-700"
                >
                  <p className="text-2xl font-semibold text-sky-900">{a.code}</p>
                  <p className="text-sm text-slate-700">{a.name}</p>
                  <p className="text-xs text-slate-500">{a.city}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-semibold">Recent demo flights</h2>
              <Badge tone="demo">{brand.copy.demoBadge}</Badge>
            </div>
            {recent.length === 0 ? (
              <EmptyState title="No demo flights" description="Try another airport." />
            ) : (
              <ul className="flex flex-col gap-2">
                {recent.map((f) => (
                  <li key={f.providerFlightId}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white/80 px-4 py-3 text-left"
                      onClick={() => {
                        setAirlineCode(f.airlineCode);
                        setFlightNumber(f.flightNumber);
                        setFoundFlight(f);
                        store.setFlight(f);
                        store.setAirport(f.origin);
                        setStep("prefs");
                      }}
                    >
                      <span className="font-semibold">
                        {f.airlineCode}
                        {f.flightNumber} → {f.destination}
                      </span>
                      <span className="text-sm text-slate-600">
                        {f.status.replace("_", " ")} · Gate {f.gate ?? "—"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <Card className="flex flex-col gap-4">
          {foundFlight || store.flight ? (
            <div className="rounded-xl bg-sky-50 p-3">
              <div className="flex items-center gap-2">
                <p className="text-lg font-semibold">
                  {(foundFlight ?? store.flight)!.airlineCode}
                  {(foundFlight ?? store.flight)!.flightNumber}
                </p>
                <Badge tone="demo">{brand.copy.demoBadge}</Badge>
              </div>
              <p className="text-sm text-slate-700">
                Gate {(foundFlight ?? store.flight)!.gate} · Terminal {(foundFlight ?? store.flight)!.terminal} ·{" "}
                {(foundFlight ?? store.flight)!.status.replace("_", " ")}
              </p>
              <p className="mt-1 text-xs text-slate-500">{brand.copy.airlineDisclaimer}</p>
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

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-slate-700">How are you arriving?</legend>
            {ARRIVAL.map((a) => (
              <label key={a.id} className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-3">
                <input
                  type="radio"
                  name="arrival"
                  checked={store.arrivalMode === a.id}
                  onChange={() => store.setArrivalMode(a.id)}
                />
                {a.label}
              </label>
            ))}
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-slate-700">Security preference</legend>
            {SECURITY.map((s) => (
              <label key={s.id} className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-3">
                <input
                  type="radio"
                  name="security"
                  checked={store.securityPreference === s.id}
                  onChange={() => store.setSecurityPreference(s.id)}
                />
                {s.label}
              </label>
            ))}
          </fieldset>

          {error && <ErrorState title="Planning error" description={error} />}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep("lookup")} className="flex-1">
              Back
            </Button>
            <Button onClick={buildPlan} className="flex-1" disabled={loading}>
              {loading ? "Calculating…" : "See my trip"}
            </Button>
          </div>
        </Card>
      )}

      {fact && (
        <Card className="border-teal-200 bg-teal-50/70">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-900">{brand.copy.factHome}</p>
          <p className="mt-2 font-display text-lg font-semibold text-slate-900">{fact.headline}</p>
          <p className="mt-1 text-sm text-slate-700">{fact.factText}</p>
          <p className="mt-2 text-xs text-slate-500">Source: {fact.sourceName} · Sourced fact</p>
        </Card>
      )}
    </div>
  );
}
