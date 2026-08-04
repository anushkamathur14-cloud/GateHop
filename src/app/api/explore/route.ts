import { NextResponse } from "next/server";
import { demoRepo } from "@/data/repo";
import { rankRecommendations } from "@/lib/sponsored/ranker";
import { AirportCodeSchema } from "@/domain/schemas";
import { z } from "zod";

const Query = z.object({
  airport: AirportCodeSchema,
  startId: z.string(),
  gateId: z.string(),
  category: z.string().optional(),
  sessionId: z.string().default("anon"),
  minutesBeforeBoarding: z.coerce.number().default(90),
  personalizedDisabled: z.coerce.boolean().default(false),
  maxDetourMinutes: z.coerce.number().optional(),
  openNow: z.coerce.boolean().optional(),
  dietary: z.string().optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = Query.safeParse({
    airport: searchParams.get("airport"),
    startId: searchParams.get("startId"),
    gateId: searchParams.get("gateId"),
    category: searchParams.get("category") || undefined,
    sessionId: searchParams.get("sessionId") || "anon",
    minutesBeforeBoarding: searchParams.get("minutesBeforeBoarding") ?? 90,
    personalizedDisabled: searchParams.get("personalizedDisabled") ?? false,
    maxDetourMinutes: searchParams.get("maxDetourMinutes") || undefined,
    openNow: searchParams.get("openNow") || undefined,
    dietary: searchParams.get("dietary") || undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const code = parsed.data.airport;
  let pois = demoRepo.getPois(code);
  if (parsed.data.openNow) pois = pois.filter((p) => p.openNow);
  const ranked = rankRecommendations(pois, demoRepo.getCampaigns(), {
    airportCode: code,
    nodes: demoRepo.getNodes(code),
    edges: demoRepo.getEdges(code),
    startId: parsed.data.startId,
    gateId: parsed.data.gateId,
    queryCategory: parsed.data.category,
    dietary: parsed.data.dietary?.split(",").filter(Boolean),
    minutesBeforeBoarding: parsed.data.minutesBeforeBoarding,
    sessionId: parsed.data.sessionId,
    personalizedDisabled: parsed.data.personalizedDisabled,
    maxDetourMinutes: parsed.data.maxDetourMinutes,
  });
  return NextResponse.json({ recommendations: ranked, isDemo: true });
}
