import type { NormalizedFlight, AirportCode } from "@/domain/schemas";

export interface FlightProvider {
  readonly providerName: string;
  readonly isDemo: boolean;
  lookupFlight(params: {
    airlineCode: string;
    flightNumber: string;
    departureDate: string;
    origin?: AirportCode;
  }): Promise<NormalizedFlight | null>;
  getFlightById(providerFlightId: string): Promise<NormalizedFlight | null>;
  listDemoFlights(airport?: AirportCode): Promise<NormalizedFlight[]>;
}

const cache = new Map<string, { at: number; flight: NormalizedFlight }>();
const CACHE_MS = 60_000;

export function getCachedFlight(key: string): NormalizedFlight | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_MS) {
    cache.delete(key);
    return null;
  }
  return hit.flight;
}

export function setCachedFlight(key: string, flight: NormalizedFlight) {
  cache.set(key, { at: Date.now(), flight });
}
