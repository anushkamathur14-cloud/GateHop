import { NextResponse } from "next/server";
import { demoRepo } from "@/data/repo";
import { AirportCodeSchema } from "@/domain/schemas";
import { z } from "zod";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = AirportCodeSchema.parse(searchParams.get("airport") ?? "SEA");
  const airport = demoRepo.getAirport(code);
  return NextResponse.json({
    rules: airport.rules,
    securityCheckpoints: airport.securityCheckpoints,
    nodes: demoRepo.getNodes(code),
    edges: demoRepo.getEdges(code),
    pois: demoRepo.getPois(code),
    reports: demoRepo.getReports({ airport: code }),
    disruptions: demoRepo.getDisruptions(code),
    facts: demoRepo.getFacts(code),
    isDemo: true,
  });
}

const ReportBody = z.object({
  airportCode: AirportCodeSchema,
  category: z.string(),
  description: z.string().min(3).max(500),
  terminal: z.string().optional(),
  concourse: z.string().optional(),
  nodeId: z.string().optional(),
  poiId: z.string().optional(),
  currentlyHere: z.boolean().optional(),
  anonymous: z.boolean().optional(),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = ReportBody.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const result = demoRepo.addReport({
    ...parsed.data,
    category: parsed.data.category as never,
  });
  return NextResponse.json(result, { status: result.duplicate ? 200 : 201 });
}
