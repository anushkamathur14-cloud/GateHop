import { seed } from "@/data/seed";
import type { AirportCode, NormalizedFlight } from "@/domain/schemas";
import {
  type FlightProvider,
  getCachedFlight,
  setCachedFlight,
} from "./types";

function matchKey(airline: string, number: string, date: string, origin?: string) {
  return `${airline.toUpperCase()}-${number}-${date}-${origin ?? "*"}`;
}

function digits(value: string) {
  return value.replace(/\D/g, "") || "0";
}

function synthesizeDemoFlight(params: {
  airlineCode: string;
  flightNumber: string;
  departureDate: string;
  origin?: AirportCode;
}): NormalizedFlight {
  const origin = params.origin ?? "SEA";
  const airport = seed.airports[origin];
  const gates = airport.nodes.filter((n) => n.type === "gate");
  const n = Number(digits(params.flightNumber));
  const gateNode = gates[n % Math.max(gates.length, 1)] ?? gates[0];
  const gate = gateNode?.label.replace(/^Gate\s+/i, "") ?? "A1";
  const concourse = gateNode?.concourse ?? gate.charAt(0);
  const terminal = gateNode?.terminal ?? airport.rules.terminals[0] ?? "Main Terminal";

  // Mid-afternoon local-ish departure on the requested date
  const hour = 12 + (n % 8);
  const minute = (n * 7) % 60;
  const scheduled = new Date(
    `${params.departureDate}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00.000Z`,
  );
  const arrival = new Date(scheduled.getTime() + 2.5 * 3600_000);

  const destinations: Record<AirportCode, string[]> = {
    SEA: ["SFO", "LAX", "JFK", "DEN", "PDX", "YVR"],
    ORD: ["SEA", "BOS", "MIA", "DFW", "MSP", "LHR"],
    ATL: ["MCO", "JFK", "SEA", "ORD", "BNA", "CDG"],
  };
  const destination = destinations[origin][n % destinations[origin].length];

  return {
    providerFlightId: `mock-synth-${origin}-${params.airlineCode.toUpperCase()}${digits(params.flightNumber)}-${params.departureDate}`,
    airlineCode: params.airlineCode.toUpperCase().slice(0, 3),
    flightNumber: digits(params.flightNumber),
    origin,
    destination,
    scheduledDeparture: scheduled.toISOString(),
    estimatedDeparture: scheduled.toISOString(),
    scheduledArrival: arrival.toISOString(),
    estimatedArrival: arrival.toISOString(),
    status: "on_time",
    terminal,
    concourse,
    gate,
    previousGate: null,
    lastUpdated: new Date().toISOString(),
    providerName: "MockFlightProvider",
    isDemo: true,
  };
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
    const airline = params.airlineCode.trim().toUpperCase();
    const number = digits(params.flightNumber);
    if (!airline || !number) return null;

    const key = matchKey(airline, number, params.departureDate, params.origin);
    const cached = getCachedFlight(key);
    if (cached) return cached;

    const curated =
      seed.flights.find((f) => {
        const sameFlight =
          f.airlineCode.toUpperCase() === airline && digits(f.flightNumber) === number;
        const sameOrigin = !params.origin || f.origin === params.origin;
        return sameFlight && sameOrigin;
      }) ?? null;

    const shiftToDate = (iso: string) => {
      const d = new Date(iso);
      const [y, m, day] = params.departureDate.split("-").map(Number);
      d.setUTCFullYear(y, m - 1, day);
      return d.toISOString();
    };

    const flight: NormalizedFlight = curated
      ? {
          ...curated,
          scheduledDeparture: shiftToDate(curated.scheduledDeparture),
          estimatedDeparture: shiftToDate(curated.estimatedDeparture),
          scheduledArrival: curated.scheduledArrival
            ? shiftToDate(curated.scheduledArrival)
            : undefined,
          estimatedArrival: curated.estimatedArrival
            ? shiftToDate(curated.estimatedArrival)
            : undefined,
          lastUpdated: new Date().toISOString(),
        }
      : synthesizeDemoFlight({
          airlineCode: airline,
          flightNumber: number,
          departureDate: params.departureDate,
          origin: params.origin,
        });

    setCachedFlight(key, flight);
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
