import type { AirportCode, FlightStatus, NormalizedFlight } from "@/domain/schemas";
import {
  type FlightProvider,
  getCachedFlight,
  setCachedFlight,
} from "./types";

/**
 * FlightAware AeroAPI adapter — only used when FLIGHTAWARE_API_KEY is set.
 * Runs server-side only; never expose the key to the browser.
 */
export class FlightAwareProvider implements FlightProvider {
  readonly providerName = "FlightAware";
  readonly isDemo = false;

  constructor(private readonly apiKey: string) {}

  async lookupFlight(params: {
    airlineCode: string;
    flightNumber: string;
    departureDate: string;
    origin?: AirportCode;
  }): Promise<NormalizedFlight | null> {
    const ident = `${params.airlineCode}${params.flightNumber}`.toUpperCase();
    const key = `fa-${ident}-${params.departureDate}`;
    const cached = getCachedFlight(key);
    if (cached) return cached;

    const url = `https://aeroapi.flightaware.com/aeroapi/flights/${ident}?start=${params.departureDate}&end=${params.departureDate}`;
    const res = await fetch(url, {
      headers: { "x-apikey": this.apiKey },
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      flights?: Array<Record<string, unknown>>;
    };
    const raw = data.flights?.[0];
    if (!raw) return null;
    const flight = normalizeFlightAware(raw);
    setCachedFlight(key, flight);
    return flight;
  }

  async getFlightById(providerFlightId: string): Promise<NormalizedFlight | null> {
    const cached = getCachedFlight(providerFlightId);
    if (cached) return cached;
    const url = `https://aeroapi.flightaware.com/aeroapi/flights/${providerFlightId}`;
    const res = await fetch(url, {
      headers: { "x-apikey": this.apiKey },
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const raw = (await res.json()) as Record<string, unknown>;
    const flight = normalizeFlightAware(raw);
    setCachedFlight(providerFlightId, flight);
    return flight;
  }

  async listDemoFlights(): Promise<NormalizedFlight[]> {
    return [];
  }
}

function normalizeFlightAware(raw: Record<string, unknown>): NormalizedFlight {
  const origin = String(
    (raw.origin as { code_iata?: string })?.code_iata ?? raw.origin ?? "SEA",
  ).slice(0, 3) as AirportCode;
  const statusRaw = String(raw.status ?? "Scheduled").toLowerCase();
  let status: FlightStatus = "scheduled";
  if (statusRaw.includes("cancel")) status = "cancelled";
  else if (statusRaw.includes("board")) status = "boarding";
  else if (statusRaw.includes("delay")) status = "delayed";
  else if (statusRaw.includes("on time") || statusRaw.includes("scheduled")) status = "on_time";

  return {
    providerFlightId: String(raw.fa_flight_id ?? raw.ident ?? "unknown"),
    airlineCode: String(raw.operator_iata ?? raw.ident ?? "XX").slice(0, 2).toUpperCase(),
    flightNumber: String(raw.flight_number ?? raw.ident ?? "").replace(/\D/g, ""),
    origin,
    destination: String(
      (raw.destination as { code_iata?: string })?.code_iata ?? "XXX",
    ),
    scheduledDeparture: String(raw.scheduled_out ?? raw.scheduled_off ?? new Date().toISOString()),
    estimatedDeparture: String(raw.estimated_out ?? raw.scheduled_out ?? new Date().toISOString()),
    scheduledArrival: raw.scheduled_in ? String(raw.scheduled_in) : undefined,
    estimatedArrival: raw.estimated_in ? String(raw.estimated_in) : undefined,
    status,
    terminal: raw.origin_terminal ? String(raw.origin_terminal) : null,
    concourse: null,
    gate: raw.gate_origin ? String(raw.gate_origin) : null,
    baggageClaim: raw.baggage_claim ? String(raw.baggage_claim) : null,
    lastUpdated: new Date().toISOString(),
    providerName: "FlightAware",
    isDemo: false,
  };
}
