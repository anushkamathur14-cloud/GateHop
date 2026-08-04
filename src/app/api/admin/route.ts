import { NextResponse } from "next/server";
import { demoRepo } from "@/data/repo";
import { getSecurityWaitProvider } from "@/providers/security";
import { z } from "zod";
import { AirportCodeSchema } from "@/domain/schemas";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const airport = searchParams.get("airport") as "SEA" | "ORD" | "ATL" | undefined;
  return NextResponse.json({
    reports: demoRepo.getReports({ airport }),
    disruptions: demoRepo.getDisruptions(airport),
    facts: demoRepo.getFacts(airport),
    analytics: demoRepo.getAnalytics(),
  });
}

const Body = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("moderate_report"),
    id: z.string(),
    status: z.enum(["verified", "rejected", "resolved", "pending"]),
  }),
  z.object({
    action: z.literal("close_edge"),
    edgeId: z.string(),
    closed: z.boolean(),
  }),
  z.object({
    action: z.literal("close_poi"),
    poiId: z.string(),
    closed: z.boolean(),
  }),
  z.object({
    action: z.literal("update_fact"),
    id: z.string(),
    patch: z.record(z.string(), z.unknown()),
  }),
  z.object({
    action: z.literal("update_security"),
    checkpointId: z.string(),
    standardWaitMinutes: z.number().optional(),
    precheckWaitMinutes: z.number().optional(),
    clearWaitMinutes: z.number().optional(),
    openStatus: z.enum(["open", "closed", "limited"]).optional(),
  }),
  z.object({
    action: z.literal("add_disruption"),
    disruption: z.object({
      id: z.string(),
      airportCode: AirportCodeSchema,
      title: z.string(),
      description: z.string(),
      affectedNodeIds: z.array(z.string()).default([]),
      affectedEdgeIds: z.array(z.string()).default([]),
      startsAt: z.string(),
      endsAt: z.string().nullable(),
      status: z.enum(["active", "resolved"]),
    }),
  }),
]);

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;
  switch (data.action) {
    case "moderate_report":
      return NextResponse.json({ report: demoRepo.moderateReport(data.id, data.status) });
    case "close_edge":
      demoRepo.closeEdge(data.edgeId, data.closed);
      return NextResponse.json({ ok: true });
    case "close_poi":
      demoRepo.closePoi(data.poiId, data.closed);
      return NextResponse.json({ ok: true });
    case "update_fact":
      return NextResponse.json({ fact: demoRepo.updateFact(data.id, data.patch as never) });
    case "update_security": {
      const provider = getSecurityWaitProvider();
      if (!provider.updateWait) {
        return NextResponse.json({ error: "Provider does not support updates" }, { status: 400 });
      }
      const wait = await provider.updateWait(data.checkpointId, {
        standardWaitMinutes: data.standardWaitMinutes,
        precheckWaitMinutes: data.precheckWaitMinutes,
        clearWaitMinutes: data.clearWaitMinutes,
        openStatus: data.openStatus,
      });
      return NextResponse.json({ wait });
    }
    case "add_disruption":
      return NextResponse.json({ disruption: demoRepo.addDisruption(data.disruption) });
  }
}
