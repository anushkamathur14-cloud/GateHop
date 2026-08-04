import { FlightAwareProvider } from "./flightaware";
import { MockFlightProvider } from "./mock";
import type { FlightProvider } from "./types";

export function getFlightProvider(): FlightProvider {
  const key = process.env.FLIGHTAWARE_API_KEY;
  const enableLive = process.env.NEXT_PUBLIC_ENABLE_LIVE_FLIGHTS === "true";
  if (key && enableLive) {
    return new FlightAwareProvider(key);
  }
  return new MockFlightProvider();
}

export type { FlightProvider } from "./types";
