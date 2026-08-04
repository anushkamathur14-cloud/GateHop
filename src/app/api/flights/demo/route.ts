import { NextResponse } from "next/server";
import { getFlightProvider } from "@/providers/flight";
import { AirportCodeSchema } from "@/domain/schemas";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const origin = searchParams.get("origin");
  const parsed = origin ? AirportCodeSchema.safeParse(origin) : null;
  const provider = getFlightProvider();
  const flights = await provider.listDemoFlights(parsed?.success ? parsed.data : undefined);
  return NextResponse.json({ flights, isDemo: provider.isDemo, provider: provider.providerName });
}
