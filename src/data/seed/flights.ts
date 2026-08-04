import type { FlightStatus, NormalizedFlight } from "@/domain/schemas";

const now = new Date();
const at = (minutes: number) => new Date(now.getTime() + minutes * 60_000).toISOString();

const statuses: FlightStatus[] = ["on_time", "delayed", "gate_changed", "terminal_changed", "boarding", "cancelled"];
const airportFlights = (
  airport: "SEA" | "ORD" | "ATL",
  destinations: string[],
  terminals: string[],
  gates: string[],
): NormalizedFlight[] => statuses.map((status, index) => ({
  providerFlightId: `mock-${airport}-${index + 1}`,
  airlineCode: ["GH", "NW", "AS", "DL", "UA", "AA"][index],
  flightNumber: `${100 + index}`,
  origin: airport,
  destination: destinations[index],
  scheduledDeparture: at(index === 4 ? 45 : 75 + index * 50),
  estimatedDeparture: at(status === "delayed" ? 190 : index === 4 ? 45 : 75 + index * 50),
  scheduledArrival: at(180 + index * 50),
  estimatedArrival: at(status === "delayed" ? 290 : 180 + index * 50),
  status,
  terminal: terminals[index],
  concourse: gates[index]?.charAt(0) ?? null,
  gate: status === "cancelled" ? null : gates[index],
  previousGate: status === "gate_changed" ? `${gates[index].charAt(0)}${Number(gates[index].slice(1)) - 1}` : null,
  lastUpdated: now.toISOString(),
  providerName: "MockFlightProvider",
  isDemo: true,
}));

export const flights: NormalizedFlight[] = [
  ...airportFlights("SEA", ["SFO", "LAX", "JFK", "DEN", "PDX", "YVR"], Array(6).fill("Main Terminal"), ["A1", "B2", "C3", "D1", "N2", "S4"]),
  ...airportFlights("ORD", ["SEA", "BOS", "MIA", "DFW", "MSP", "LHR"], ["T1", "T2", "T3", "T5", "T1", "T5"], ["T11", "T22", "T33", "T51", "T12", "T54"]),
  ...airportFlights("ATL", ["MCO", "JFK", "SEA", "ORD", "BNA", "CDG"], Array(5).fill("Domestic Terminal").concat("International Terminal"), ["T1", "A2", "B3", "C1", "D2", "F4"]),
];
