import { MockFlightProvider } from "./mock";
import type { FlightProvider } from "./types";

/** Demo-only flight provider. Live FlightAware integration removed. */
export function getFlightProvider(): FlightProvider {
  return new MockFlightProvider();
}

export type { FlightProvider } from "./types";
