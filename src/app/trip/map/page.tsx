"use client";

import { useEffect, useMemo, useState } from "react";
import { AirportMap } from "@/components/map/AirportMap";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState, LoadingState } from "@/components/ui/primitives";
import { useJourneyStore } from "@/stores/journey";
import type { MapEdge, MapNode, PointOfInterest, CommunityReport } from "@/domain/schemas";
import { brand } from "@/config/brand";
import { formatMinutes } from "@/lib/utils";

export default function MapPage() {
  const { plan, airportCode, personalizedDisabled, sessionId } = useJourneyStore();
  const [nodes, setNodes] = useState<MapNode[]>([]);
  const [edges, setEdges] = useState<MapEdge[]>([]);
  const [pois, setPois] = useState<PointOfInterest[]>([]);
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [floor, setFloor] = useState<number | undefined>(undefined);
  const [accessible, setAccessible] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [onRoute, setOnRoute] = useState(false);
  const [under5, setUnder5] = useState(false);
  const [category, setCategory] = useState<string>("all");
  const [selected, setSelected] = useState<PointOfInterest | null>(null);
  const [sponsoredIds, setSponsoredIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const code = plan?.airportCode ?? airportCode;

  useEffect(() => {
    if (!code) return;
    setLoading(true);
    fetch(`/api/airports?airport=${code}`)
      .then((r) => r.json())
      .then((d) => {
        setNodes(d.nodes ?? []);
        setEdges(d.edges ?? []);
        setPois(d.pois ?? []);
        setReports(d.reports ?? []);
      })
      .finally(() => setLoading(false));
  }, [code]);

  useEffect(() => {
    if (!plan?.startNodeId || !plan.gateNodeId || !code) return;
    const qs = new URLSearchParams({
      airport: code,
      startId: plan.startNodeId,
      gateId: plan.gateNodeId,
      sessionId,
      personalizedDisabled: String(personalizedDisabled),
      minutesBeforeBoarding: String(plan.boardingCountdownMinutes ?? 90),
      maxDetourMinutes: under5 ? "5" : "15",
    });
    fetch(`/api/explore?${qs}`)
      .then((r) => r.json())
      .then((d) => {
        const ids = (d.recommendations ?? [])
          .filter((r: { sponsored: boolean }) => r.sponsored)
          .map((r: { poi: PointOfInterest }) => r.poi.id);
        setSponsoredIds(ids);
      });
  }, [plan, code, sessionId, personalizedDisabled, under5]);

  const floors = useMemo(
    () => Array.from(new Set(nodes.map((n) => n.floor))).sort((a, b) => a - b),
    [nodes],
  );

  const filteredPois = useMemo(() => {
    const routeSet = new Set(plan?.route?.path ?? []);
    return pois.filter((p) => {
      if (openNow && !p.openNow) return false;
      if (category !== "all" && p.category !== category) return false;
      if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (onRoute && !routeSet.has(p.nodeId)) return false;
      if (accessible && ["stairs", "escalator"].includes(p.category)) return false;
      return true;
    });
  }, [pois, openNow, category, search, onRoute, plan, accessible]);

  if (!code) {
    return <EmptyState title="Pick an airport first" description="Start from the home screen." />;
  }
  if (loading) return <LoadingState label="Loading schematic map…" />;

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-semibold text-sky-950">Airport map</h1>
        <Badge tone="demo">Original schematic</Badge>
      </div>
      <p className="text-sm text-slate-600">
        Normalized coordinates, not official airport artwork. Walk time{" "}
        {plan?.route ? formatMinutes(plan.route.totalSeconds / 60) : "—"}.
      </p>

      <div className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="floor">
          Floor
        </label>
        <select
          id="floor"
          className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm"
          value={floor ?? ""}
          onChange={(e) => setFloor(e.target.value ? Number(e.target.value) : undefined)}
        >
          <option value="">All floors</option>
          {floors.map((f) => (
            <option key={f} value={f}>
              Floor {f}
            </option>
          ))}
        </select>
        <select
          className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Category filter"
        >
          <option value="all">All categories</option>
          <option value="restroom">Restrooms</option>
          <option value="coffee">Coffee</option>
          <option value="restaurant">Restaurants</option>
          <option value="retail">Retail</option>
          <option value="charging">Charging</option>
        </select>
        <input
          className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm"
          placeholder="Search places"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search places"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { label: "Accessible route", value: accessible, set: setAccessible },
          { label: "On my route", value: onRoute, set: setOnRoute },
          { label: "Open now", value: openNow, set: setOpenNow },
          { label: "Under 5-min detour", value: under5, set: setUnder5 },
        ].map((t) => (
          <button
            key={t.label}
            type="button"
            aria-pressed={t.value}
            onClick={() => t.set(!t.value)}
            className={`min-h-11 rounded-xl px-3 text-sm font-medium ${
              t.value ? "bg-sky-800 text-white" : "border border-slate-300 bg-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <AirportMap
        nodes={nodes}
        edges={edges}
        pois={filteredPois}
        reports={reports}
        routePath={plan?.route?.path}
        startId={plan?.startNodeId}
        endId={plan?.gateNodeId}
        sponsoredPoiIds={sponsoredIds}
        floor={floor}
        onSelectPoi={setSelected}
      />

      {plan?.route?.explanations && (
        <Card>
          <h2 className="font-semibold">Why this route</h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-700">
            {plan.route.explanations.map((e, i) => (
              <li key={i}>• {e}</li>
            ))}
          </ul>
        </Card>
      )}

      {selected && (
        <Card className="border-sky-300" role="dialog" aria-label="Location details">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold">{selected.name}</h2>
              <p className="text-sm text-slate-600">
                {selected.category} · {selected.terminal}
                {selected.concourse ? ` / ${selected.concourse}` : ""} ·{" "}
                {selected.openNow ? "Open" : "Closed"}
              </p>
            </div>
            {sponsoredIds.includes(selected.id) && (
              <Badge tone="sponsored">{brand.copy.sponsoredBadge}</Badge>
            )}
          </div>
          <p className="mt-2 text-sm text-slate-700">
            {selected.beforeSecurity ? "Before security" : "After security"} · Avg visit ~
            {selected.averageServiceMinutes} min
          </p>
          {selected.isSampleMerchant && (
            <p className="mt-1 text-xs text-amber-800">Sample merchant for demo purposes.</p>
          )}
          <Button variant="outline" className="mt-3" onClick={() => setSelected(null)}>
            Close
          </Button>
        </Card>
      )}
    </div>
  );
}
