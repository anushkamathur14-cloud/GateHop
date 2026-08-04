"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import Link from "next/link";
import { useEffect, useState } from "react";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState, ErrorState, LoadingState } from "@/components/ui/primitives";
import { useJourneyStore } from "@/stores/journey";
import type { RankedRecommendation } from "@/lib/sponsored/ranker";

const filters = [
  "Near me", "On my route", "Open now", "Coffee", "Quick meals", "Sit-down", "Vegetarian", "Vegan",
  "Halal", "Gluten-conscious", "Local gifts", "Travel essentials", "Work-friendly", "Lounges",
  "Mobile ordering", "Under 5-min detour", "Under 10-min detour",
];

const categories: Record<string, string> = {
  Coffee: "coffee", "Quick meals": "quick meals", "Sit-down": "restaurant", Lounges: "lounge",
  "Local gifts": "retail", "Travel essentials": "retail",
};
const dietary = new Set(["Vegetarian", "Vegan", "Halal", "Gluten-conscious"]);

export default function ExplorePage() {
  const { plan, airportCode, personalizedDisabled, setPersonalizedDisabled, sessionId } = useJourneyStore();
  const [selected, setSelected] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<RankedRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [why, setWhy] = useState<string | null>(null);
  const code = plan?.airportCode ?? airportCode;

  useEffect(() => {
    if (!code || !plan?.startNodeId || !plan.gateNodeId) return;
    const params = new URLSearchParams({
      airport: code, startId: plan.startNodeId, gateId: plan.gateNodeId, sessionId,
      personalizedDisabled: String(personalizedDisabled),
      minutesBeforeBoarding: String(plan.boardingCountdownMinutes ?? 90),
    });
    const category = selected.map((filter) => categories[filter]).find(Boolean);
    const diets = selected.filter((filter) => dietary.has(filter));
    if (category) params.set("category", category);
    if (diets.length) params.set("dietary", diets.join(","));
    if (selected.includes("Open now")) params.set("openNow", "true");
    if (selected.includes("Under 5-min detour")) params.set("maxDetourMinutes", "5");
    else if (selected.includes("Under 10-min detour")) params.set("maxDetourMinutes", "10");
    setLoading(true); setError(null);
    fetch(`/api/explore?${params}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Recommendations are unavailable.");
        setRecommendations(data.recommendations ?? []);
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load recommendations."))
      .finally(() => setLoading(false));
  }, [code, plan?.startNodeId, plan?.gateNodeId, plan?.boardingCountdownMinutes, personalizedDisabled, selected, sessionId]);

  if (!plan?.startNodeId || !plan.gateNodeId || !code) {
    return <div className="flex flex-col gap-3"><EmptyState title="Plan your route first" description="Build a trip so GateHop can keep recommendations on the way to your gate." /><Button asChild><Link href="/">Plan a trip</Link></Button></div>;
  }

  function toggle(filter: string) {
    setSelected((current) => current.includes(filter) ? current.filter((item) => item !== filter) : [...current, filter]);
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <div>
        <p className="text-sm font-semibold text-teal-800">Along your route to {plan.flight?.gate ?? "your gate"}</p>
        <h1 className="font-display text-3xl font-semibold text-sky-950">Worth the detour</h1>
        <p className="mt-1 text-sm text-slate-600">Recommendations protect your boarding time first.</p>
      </div>
      <div className="flex flex-wrap gap-2" aria-label="Explore filters">
        {filters.map((filter) => <button key={filter} type="button" onClick={() => toggle(filter)} aria-pressed={selected.includes(filter)}
          className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${selected.includes(filter) ? "border-sky-800 bg-sky-800 text-white" : "border-slate-300 bg-white text-slate-700"}`}>{filter}</button>)}
      </div>
      {loading && <LoadingState label="Finding stops that fit your route…" />}
      {error && <ErrorState title="Could not load stops" description={error} />}
      {!loading && !error && recommendations.length === 0 && <EmptyState title="Nothing fits this route yet" description="Try removing a filter or check a wider detour." />}
      <div className="flex flex-col gap-3">
        {recommendations.map((recommendation) => {
          const { poi, sponsored, detourMinutes, walkingMinutes } = recommendation;
          return <Card key={poi.id} className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-xl font-semibold text-slate-900">{poi.name}</h2>
              <p className="text-sm text-slate-600">{poi.category} · {poi.terminal ?? "Terminal"}{poi.concourse ? ` · Concourse ${poi.concourse}` : ""}</p></div>
              {sponsored && <Badge tone="sponsored">{brand.copy.sponsoredBadge}</Badge>}</div>
            <div className="flex flex-wrap gap-2 text-xs font-medium"><Badge tone={poi.openNow ? "ok" : "warning"}>{poi.openNow ? "Open now" : "Closed"}</Badge>
              <Badge tone="neutral">~{Math.ceil(walkingMinutes)} min walk · {Math.ceil(detourMinutes)} min detour</Badge>
              <Badge tone="neutral">{poi.beforeSecurity ? "Before security" : "After security"}</Badge></div>
            <p className="text-sm text-slate-700"><span className="font-semibold">{poi.name}</span> is a {Math.max(1, Math.ceil(detourMinutes))}-minute detour and keeps you on schedule.</p>
            {recommendation.offer && <p className="rounded-xl bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-950">{recommendation.offer}</p>}
            {sponsored && <button className="w-fit text-sm font-semibold text-sky-800 underline" onClick={() => setWhy(recommendation.whySeeingThis)}>{brand.copy.whySponsored}</button>}
          </Card>;
        })}
      </div>
      {why && <Card className="border-violet-200 bg-violet-50"><p className="font-semibold text-violet-950">Why this appears</p><p className="mt-1 text-sm text-violet-950">{why}</p><Button className="mt-3" size="sm" variant="outline" onClick={() => setWhy(null)}>Close</Button></Card>}
      {!personalizedDisabled && <button className="w-fit text-sm font-semibold text-sky-800 underline" onClick={() => setPersonalizedDisabled(true)}>{brand.copy.turnOffPersonalized}</button>}
      <Button asChild variant="outline"><Link href="/trip">Back to trip</Link></Button>
    </div>
  );
}
