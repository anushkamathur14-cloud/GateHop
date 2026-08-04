"use client";

import { useEffect, useState } from "react";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Badge, Card, ErrorState, LoadingState } from "@/components/ui/primitives";
import { useJourneyStore } from "@/stores/journey";

type PrivacyData = { privacyBlurb: string; collected: string[]; retailersSee: string[]; retention: string };

export default function PrivacyPage() {
  const { personalizedDisabled, setPersonalizedDisabled } = useJourneyStore();
  const [data, setData] = useState<PrivacyData | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { fetch("/api/privacy").then((r) => r.json()).then(setData).catch(() => setError("Privacy details are unavailable right now.")); }, []);
  async function act(action: "opt_out_personalized" | "delete_my_data") {
    setError(null);
    try { const response = await fetch("/api/privacy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, userId: "guest" }) }); const result = await response.json(); if (!response.ok) throw new Error("Could not update your privacy setting."); if (action === "opt_out_personalized") setPersonalizedDisabled(true); if (action === "delete_my_data") setPersonalizedDisabled(false); setMessage(result.message ?? "Your privacy setting has been updated."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update your privacy setting."); }
  }
  if (!data && !error) return <LoadingState label="Loading privacy center…" />;
  return <div className="flex flex-col gap-4 animate-fade-up">
    <div><h1 className="font-display text-3xl font-semibold text-sky-950">Privacy center</h1><p className="mt-1 text-slate-700">{data?.privacyBlurb ?? brand.privacyBlurb}</p></div>
    {error && <ErrorState title="Privacy center unavailable" description={error} />}
    {data && <><Card><h2 className="font-display text-xl font-semibold">What we collect</h2><ul className="mt-3 space-y-2 text-sm text-slate-700">{data.collected.map((item) => <li key={item}>• {item}</li>)}</ul></Card>
      <Card><h2 className="font-display text-xl font-semibold">Why we collect it</h2><p className="mt-2 text-sm text-slate-700">To build your route, show relevant airport information, and improve aggregate service availability. Recommendations never override navigation or safety alerts.</p></Card>
      <Card><h2 className="font-display text-xl font-semibold">Retention</h2><p className="mt-2 text-sm text-slate-700">{data.retention}</p></Card>
      <Card><h2 className="font-display text-xl font-semibold">What retailers see</h2><ul className="mt-3 space-y-2 text-sm text-slate-700">{data.retailersSee.map((item) => <li key={item}>• {item}</li>)}</ul></Card></>}
    <Card className="border-teal-200 bg-teal-50/60"><div className="flex items-center justify-between gap-3"><div><h2 className="font-display text-xl font-semibold">Personalized recommendations</h2><p className="mt-1 text-sm text-slate-700">You can browse airport stops without personalized sponsored placements.</p></div><Badge tone={personalizedDisabled ? "ok" : "neutral"}>{personalizedDisabled ? "Disabled" : "On"}</Badge></div>
      <Button className="mt-3" variant="outline" onClick={() => void act("opt_out_personalized")} disabled={personalizedDisabled}>Disable personalization</Button></Card>
    <Card><h2 className="font-display text-xl font-semibold">Delete data</h2><p className="mt-1 text-sm text-slate-700">Request deletion of saved preferences and demo-session data.</p><Button className="mt-3" variant="danger" onClick={() => void act("delete_my_data")}>Request deletion</Button></Card>
    {message && <p role="status" className="rounded-xl bg-teal-50 p-3 text-sm font-medium text-teal-950">{message}</p>}
  </div>;
}
