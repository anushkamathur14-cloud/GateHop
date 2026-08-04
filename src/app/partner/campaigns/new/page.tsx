"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, Card, ErrorState, Label, LoadingState } from "@/components/ui/primitives";
import type { MerchantLocation } from "@/domain/schemas";

export default function NewCampaignPage() {
  const [locations, setLocations] = useState<MerchantLocation[]>([]);
  const [locationId, setLocationId] = useState("");
  const [name, setName] = useState("Connection offer");
  const [offer, setOffer] = useState("10% off a qualifying purchase");
  const [message, setMessage] = useState("A quick stop that keeps you on schedule.");
  const [detour, setDetour] = useState(8);
  const [budget, setBudget] = useState(75);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { fetch("/api/partner").then((r) => r.json()).then((data) => { setLocations(data.locations ?? []); setLocationId(data.locations?.[0]?.id ?? ""); }).catch(() => setError("Merchant locations could not be loaded.")); }, []);
  const location = locations.find((item) => item.id === locationId);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!location) return; setError(null);
    const today = new Date().toISOString().slice(0, 10);
    const campaign = { id: `campaign-${Date.now()}`, merchantLocationId: location.id, name, airportCode: location.airportCode, terminal: location.terminal, concourse: location.concourse, zoneIds: [], categories: location.categories, startDate: today, endDate: "2026-12-31", activeHours: { start: "06:00", end: "22:00" }, daysOfWeek: [0, 1, 2, 3, 4, 5, 6], message, offer, maxDetourMinutes: detour, minMinutesBeforeBoarding: 25, dailyBudget: budget, bid: 1.5, active: true, flightType: "any" as const };
    const response = await fetch("/api/partner", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "campaign", campaign }) });
    if (!response.ok) return setError("Campaign could not be saved. Check the required fields.");
    setSaved(true);
  }
  if (!locations.length && !error) return <LoadingState label="Loading campaign builder…" />;
  return <div className="grid gap-5 animate-fade-up lg:grid-cols-2"><div className="flex flex-col gap-4"><div><h1 className="font-display text-3xl font-semibold text-sky-950">New campaign</h1><p className="text-sm text-slate-600">Create an offer only for travelers with enough time to use it.</p></div>
    <Card><form onSubmit={submit} className="flex flex-col gap-4"><div><Label htmlFor="location">Location</Label><select id="location" value={locationId} onChange={(e) => setLocationId(e.target.value)} className="mt-1 h-12 w-full rounded-xl border border-slate-300 bg-white px-3">{locations.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.airportCode} {item.concourse}</option>)}</select></div><div><Label htmlFor="name">Campaign name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></div><div><Label htmlFor="offer">Traveler offer</Label><Input id="offer" value={offer} onChange={(e) => setOffer(e.target.value)} required /></div><div><Label htmlFor="message">Message</Label><textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1 min-h-24 w-full rounded-xl border border-slate-300 p-3" required /></div><div className="grid grid-cols-2 gap-3"><div><Label htmlFor="detour">Max detour (minutes)</Label><Input id="detour" min={1} max={15} type="number" value={detour} onChange={(e) => setDetour(Number(e.target.value))} /></div><div><Label htmlFor="budget">Daily budget ($)</Label><Input id="budget" min={1} type="number" value={budget} onChange={(e) => setBudget(Number(e.target.value))} /></div></div>{error && <ErrorState title="Could not save campaign" description={error} />}{saved && <p className="rounded-xl bg-teal-50 p-3 text-sm font-semibold text-teal-950">Campaign saved and active in demo mode.</p>}<Button type="submit">Save campaign</Button></form></Card></div>
    <Card className="h-fit border-teal-200 bg-teal-50/50"><p className="text-xs font-semibold uppercase tracking-wide text-teal-900">Traveler preview</p><div className="mt-3 flex items-start justify-between gap-2"><div><h2 className="font-display text-xl font-semibold">{location?.name ?? "Your location"}</h2><p className="text-sm text-slate-600">{location?.terminal} · {location?.concourse}</p></div><Badge tone="sponsored">Sponsored</Badge></div><p className="mt-3 text-sm">{location?.name ?? "This stop"} is a {detour}-minute detour and keeps you on schedule.</p><p className="mt-3 rounded-xl bg-white p-3 font-semibold text-teal-950">{offer}</p><p className="mt-3 text-sm">{message}</p><p className="mt-4 text-xs text-slate-500">Shown only when the traveler has at least 25 minutes before boarding. Bid cannot outrank relevance or time feasibility.</p></Card>
  </div>;
}
