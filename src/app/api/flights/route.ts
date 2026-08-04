import { NextResponse } from "next/server";
import { getFlightProvider } from "@/providers/flight";
import { AirportCodeSchema } from "@/domain/schemas";
import { z } from "zod";

const QuerySchema = z.object({
  airlineCode: z.string().min(2).max(3),
  flightNumber: z.string().min(1).max(5),
  departureDate: z.string().min(8),
  origin: AirportCodeSchema.optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    airlineCode: searchParams.get("airlineCode"),
    flightNumber: searchParams.get("flightNumber"),
    departureDate: searchParams.get("departureDate"),
    origin: searchParams.get("origin") || undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid flight query", details: parsed.error.flatten() }, { status: 400 });
  }
  const provider = getFlightProvider();
  const flight = await provider.lookupFlight(parsed.data);
  if (!flight) {
    return NextResponse.json({ error: "Flight not found", provider: provider.providerName }, { status: 404 });
  }
  return NextResponse.json({ flight, provider: provider.providerName, isDemo: provider.isDemo });
}
