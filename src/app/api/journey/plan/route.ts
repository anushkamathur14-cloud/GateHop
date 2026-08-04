import { NextResponse } from "next/server";
import { planJourney } from "@/lib/journey/plan";
import {
  AirportCodeSchema,
  ArrivalModeSchema,
  NormalizedFlightSchema,
  SecurityPreferenceSchema,
} from "@/domain/schemas";
import { z } from "zod";

const BodySchema = z.object({
  airportCode: AirportCodeSchema,
  arrivalMode: ArrivalModeSchema,
  securityPreference: SecurityPreferenceSchema,
  manualGate: z.string().optional(),
  flight: NormalizedFlightSchema.nullable().optional(),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const plan = await planJourney({
    airportCode: parsed.data.airportCode,
    flight: parsed.data.flight ?? null,
    arrivalMode: parsed.data.arrivalMode,
    securityPreference: parsed.data.securityPreference,
    manualGate: parsed.data.manualGate,
  });
  return NextResponse.json({ plan });
}
