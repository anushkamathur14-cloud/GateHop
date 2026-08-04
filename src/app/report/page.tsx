"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, Card, EmptyState, ErrorState, Label, LoadingState } from "@/components/ui/primitives";
import { useJourneyStore } from "@/stores/journey";
import { ReportCategorySchema, type CommunityReport, type ReportCategory } from "@/domain/schemas";

const categories = ReportCategorySchema.options;
const labelFor = (value: string) => value.replaceAll("_", " ");

export default function ReportPage() {
  const { airportCode, plan } = useJourneyStore();
  const [airport, setAirport] = useState(airportCode ?? "SEA");
  const [terminal, setTerminal] = useState("");
  const [concourse, setConcourse] = useState("");
  const [category, setCategory] = useState<ReportCategory>("other");
  const [description, setDescription] = useState("");
  const [currentlyHere, setCurrentlyHere] = useState(true);
  const [anonymous, setAnonymous] = useState(true);
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (plan?.airportCode) setAirport(plan.airportCode); }, [plan?.airportCode]);
  async function load() {
    setLoading(true);
    try { const response = await fetch(`/api/reports?airport=${airport}`); const data = await response.json(); setReports(data.reports ?? []); }
    catch { setError("Recent reports could not be loaded."); } finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [airport]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(null); setMessage(null);
    try {
      const response = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ airportCode: airport, terminal: terminal || undefined, concourse: concourse || undefined, category, description, currentlyHere, anonymous }) });
      const data = await response.json();
      if (!response.ok) throw new Error("Your report could not be submitted.");
      setMessage(data.duplicate ? "A matching report was recently submitted. Thanks for helping confirm it." : "Report submitted. Other travelers can help confirm it.");
      if (!data.duplicate) setDescription("");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Your report could not be submitted."); }
  }
  async function confirm(id: string, action: "still" | "resolved" | "incorrect") {
    await fetch("/api/reports", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }) });
    await load();
  }

  return <div className="flex flex-col gap-5 animate-fade-up">
    <div><h1 className="font-display text-3xl font-semibold text-sky-950">Report a disruption</h1><p className="mt-1 text-sm text-slate-600">Share what you see to make airport navigation more reliable.</p></div>
    <Card><form className="flex flex-col gap-4" onSubmit={submit}>
      <div className="grid grid-cols-3 gap-2">{(["SEA", "ORD", "ATL"] as const).map((code) => <button type="button" key={code} onClick={() => setAirport(code)} className={`min-h-12 rounded-xl border font-semibold ${airport === code ? "border-sky-800 bg-sky-800 text-white" : "border-slate-300"}`}>{code}</button>)}</div>
      <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="terminal">Terminal</Label><Input id="terminal" value={terminal} onChange={(e) => setTerminal(e.target.value)} placeholder="e.g. Main Terminal" /></div><div><Label htmlFor="concourse">Concourse</Label><Input id="concourse" value={concourse} onChange={(e) => setConcourse(e.target.value)} placeholder="e.g. A" /></div></div>
      <div><Label htmlFor="category">What happened?</Label><select id="category" value={category} onChange={(e) => setCategory(e.target.value as ReportCategory)} className="mt-1 h-12 w-full rounded-xl border border-slate-300 bg-white px-3 capitalize">{categories.map((item) => <option key={item} value={item}>{labelFor(item)}</option>)}</select></div>
      <div><Label htmlFor="description">Description</Label><textarea id="description" required minLength={3} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 min-h-28 w-full rounded-xl border border-slate-300 bg-white p-3" placeholder="What should other travelers know?" /></div>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={currentlyHere} onChange={(e) => setCurrentlyHere(e.target.checked)} />I&apos;m currently here</label>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />Submit anonymously</label>
      {message && <p className="rounded-xl bg-teal-50 p-3 text-sm text-teal-950">{message}</p>}{error && <ErrorState title="Could not submit report" description={error} />}
      <Button type="submit">Submit report</Button>
    </form></Card>
    <section><h2 className="mb-3 font-display text-xl font-semibold">Recent reports at {airport}</h2>{loading ? <LoadingState /> : reports.length === 0 ? <EmptyState title="No reports yet" description="You can be the first to share an update." /> : <div className="flex flex-col gap-3">{reports.slice(0, 8).map((report) => <Card key={report.id}><div className="flex justify-between gap-2"><p className="font-semibold capitalize">{labelFor(report.category)}</p><Badge tone={report.moderatorVerified || report.officialVerified ? "official" : "community"}>{report.status}</Badge></div><p className="mt-1 text-sm text-slate-700">{report.description}</p><p className="mt-2 text-xs text-slate-500">{report.terminal ?? report.concourse ?? "Airport-wide"} · {report.confirmationCount} confirmations</p><div className="mt-3 grid grid-cols-3 gap-2"><Button size="sm" variant="secondary" onClick={() => void confirm(report.id, "still")}>Still happening</Button><Button size="sm" variant="outline" onClick={() => void confirm(report.id, "resolved")}>Resolved</Button><Button size="sm" variant="ghost" onClick={() => void confirm(report.id, "incorrect")}>Incorrect</Button></div></Card>)}</div>}</section>
  </div>;
}
