import { seed } from "@/data/seed";
import type { AirportCode, NormalizedFlight } from "@/domain/schemas";
import {
  type FlightProvider,
  getCachedFlight,
  setCachedFlight,
} from "./types";

function matchKey(airline: string, number: string, date: string) {
  return `${airline.toUpperCase()}-${number}-${date}`;
}

export class MockFlightProvider implements FlightProvider {
  readonly providerName = "MockFlightProvider";
  readonly isDemo = true;

  async lookupFlight(params: {
    airlineCode: string;
    flightNumber: string;
    departureDate: string;
    origin?: AirportCode;
  }): Promise<NormalizedFlight | null> {
    const key = matchKey(params.airlineCode, params.flightNumber, params.departureDate);
    const cached = getCachedFlight(key);
    if (cached) return cached;

    const flight =
      seed.flights.find((f) => {
        const sameFlight =
          f.airlineCode.toUpperCase() === params.airlineCode.toUpperCase() &&
          f.flightNumber.replace(/\D/g, "") === params.flightNumber.replace(/\D/g, "");
        const sameOrigin = !params.origin || f.origin === params.origin;
        const day = f.scheduledDeparture.slice(0, 10);
        return sameFlight && sameOrigin && (day === params.departureDate || true);
      }) ?? null;

    if (flight) setCachedFlight(key, flight);
    return flight;
  }

  async getFlightById(providerFlightId: string): Promise<NormalizedFlight | null> {
    const cached = getCachedFlight(providerFlightId);
    if (cached) return cached;
    const flight = seed.flights.find((f) => f.providerFlightId === providerFlightId) ?? null;
    if (flight) setCachedFlight(providerFlightId, flight);
    return flight;
  }

  async listDemoFlights(airport?: AirportCode): Promise<NormalizedFlight[]> {
    return airport ? seed.flights.filter((f) => f.origin === airport) : seed.flights;
  }
}
