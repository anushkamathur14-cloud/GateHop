"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { format, formatDistanceStrict } from "date-fns";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState, LoadingState } from "@/components/ui/primitives";
import { useJourneyStore } from "@/stores/journey";
import { formatMinutes } from "@/lib/utils";

export default function TripPage() {
  const { plan, setPlan, flight, airportCode, arrivalMode, securityPreference, manualGate } =
    useJourneyStore();
  const [fact, setFact] = useState<{ headline: string; factText: string; sourceName: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!plan && airportCode) {
      setRefreshing(true);
      fetch("/api/journey/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          airportCode,
          flight,
          arrivalMode,
          securityPreference,
          manualGate: manualGate || undefined,
        }),
      })
        .then((r) => r.json())
        .then((d) => setPlan(d.plan))
        .finally(() => setRefreshing(false));
    }
  }, [plan, airportCode, flight, arrivalMode, securityPreference, manualGate, setPlan]);

  useEffect(() => {
    const code = plan?.airportCode ?? airportCode;
    if (!code) return;
    fetch(`/api/airports?airport=${code}`)
      .then((r) => r.json())
      .then((d) => {
        const facts = d.facts ?? [];
        if (facts.length) setFact(facts[0]);
      });
  }, [plan?.airportCode, airportCode]);

  // Poll active trip no more than once per minute
  useEffect(() => {
    if (!flight?.providerFlightId || !airportCode) return;
    const id = setInterval(async () => {
      const res = await fetch("/api/journey/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          airportCode,
          flight,
          arrivalMode,
          securityPreference,
          manualGate: manualGate || undefined,
        }),
      });
      const data = await res.json();
      if (data.plan) setPlan(data.plan);
    }, 60_000);
    return () => clearInterval(id);
  }, [flight, airportCode, arrivalMode, securityPreference, manualGate, setPlan]);

  if (refreshing && !plan) return <LoadingState label="Building your trip…" />;
  if (!plan) {
    return (
      <div className="flex flex-col gap-4">
        <EmptyState
          title="No active trip"
          description="Look up a flight or pick an airport to get started."
        />
        <Button asChild>
          <Link href="/">Start a trip</Link>
        </Button>
      </div>
    );
  }

  const f = plan.flight;
  const tight = plan.slackMinutes != null && plan.slackMinutes < 15;

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-sky-950">Trip dashboard</h1>
          <p className="text-sm text-slate-600">Navigation first. Sponsored stops never hide alerts.</p>
        </div>
        <Badge tone="demo">{brand.copy.demoBadge}</Badge>
      </div>

      {plan.alerts.map((a, i) => (
        <div
          key={i}
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            a.severity === "critical"
              ? "border-rose-400 bg-rose-50 text-rose-950"
              : a.severity === "warning"
                ? "border-amber-400 bg-amber-50 text-amber-950"
                : "border-sky-300 bg-sky-50 text-sky-950"
          }`}
        >
          <span className="mr-2 inline-block rounded bg-white/70 px-1.5 text-xs uppercase tracking-wide">
            {a.severity}
          </span>
          {a.text}
        </div>
      ))}

      <Card className={tight ? "border-amber-400" : undefined}>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-2xl font-semibold">
            {f ? `${f.airlineCode}${f.flightNumber}` : "Manual trip"}
          </p>
          {f && <Badge tone={f.status === "cancelled" ? "warning" : "ok"}>{f.status.replaceAll("_", " ")}</Badge>}
        </div>
        {f && (
          <>
            <p className="mt-1 text-slate-700">
              To {f.destination} · Terminal {f.terminal} · Concourse {f.concourse} · Gate {f.gate}
            </p>
            <p className="text-sm text-slate-600">
              Scheduled {format(new Date(f.scheduledDeparture), "h:mm a")} · Estimated{" "}
              {format(new Date(f.estimatedDeparture), "h:mm a")}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {f.isDemo ? brand.copy.demoBadge : f.providerName} · Updated{" "}
              {formatDistanceStrict(new Date(f.lastUpdated), new Date(), { addSuffix: true })} ·{" "}
              {brand.copy.airlineDisclaimer}
            </p>
          </>
        )}
        {plan.boardingCountdownMinutes != null && (
          <p className="mt-3 font-display text-3xl font-semibold text-sky-900 animate-pulse-soft">
            {plan.boardingCountdownMinutes > 0
              ? `${Math.round(plan.boardingCountdownMinutes)} min to boarding`
              : "Boarding window"}
          </p>
        )}
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Arrive by</p>
          <p className="mt-1 text-lg font-semibold">
            {plan.recommendedAirportArrival
              ? format(new Date(plan.recommendedAirportArrival), "h:mm a")
              : "—"}
          </p>
          <p className="text-sm text-slate-600">{plan.startLabel}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Security</p>
          <p className="mt-1 text-lg font-semibold">{plan.checkpointName ?? "—"}</p>
          <p className="text-sm text-slate-600">
            Wait ~{Math.round(plan.checkpointWaitMinutes)} min · {plan.checkpointReason}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Walk to gate</p>
          <p className="mt-1 text-lg font-semibold">{formatMinutes(plan.walkToGateMinutes)}</p>
          <p className="text-sm text-slate-600">Total journey {formatMinutes(plan.totalJourneyMinutes)}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Time for stops</p>
          <p className="mt-1 text-lg font-semibold">
            {plan.slackMinutes != null ? formatMinutes(Math.max(0, plan.slackMinutes)) : "—"}
          </p>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-lg font-semibold">Timeline</h2>
        <ol className="mt-3 space-y-3">
          {plan.timeline.map((step, idx) => (
            <li key={step.id} className="flex gap-3">
              <span
                className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                  step.warning ? "bg-amber-600" : "bg-sky-800"
                }`}
                aria-hidden
              >
                {idx + 1}
              </span>
              <div>
                <p className="font-medium">{step.label}</p>
                {step.minutes > 0 && (
                  <p className="text-sm text-slate-600">~{formatMinutes(step.minutes)}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Card>

      {plan.messaging.length > 0 && (
        <Card className="bg-white/90">
          <ul className="space-y-2 text-sm text-slate-800">
            {plan.messaging.map((m, i) => (
              <li key={i}>• {m}</li>
            ))}
          </ul>
        </Card>
      )}

      {fact && (
        <Card className="border-teal-200 bg-teal-50/60">
          <p className="text-xs font-semibold uppercase text-teal-900">{brand.copy.factBoarding}</p>
          <p className="mt-1 font-medium">{fact.headline}</p>
          <p className="text-sm text-slate-700">{fact.factText}</p>
          <p className="mt-1 text-xs text-slate-500">Source: {fact.sourceName}</p>
        </Card>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild size="lg" className="flex-1">
          <Link href="/trip/map">Start navigation</Link>
        </Button>
        <Button asChild variant="secondary" size="lg" className="flex-1">
          <Link href="/explore">Explore on my route</Link>
        </Button>
      </div>
      <Button asChild variant="outline">
        <Link href="/report">Report a disruption</Link>
      </Button>
    </div>
  );
}
