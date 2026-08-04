import { seed } from "@/data/seed";
import type { AirportCode, SecurityWait } from "@/domain/schemas";
import type { SecurityWaitProvider } from "./types";

export class MockSecurityWaitProvider implements SecurityWaitProvider {
  readonly providerName = "MockSecurityWaitProvider";

  async getWaits(airport: AirportCode): Promise<SecurityWait[]> {
    return Object.values(seed.airports)
      .filter((a) => a.rules.code === airport)
      .flatMap((a) => a.securityCheckpoints);
  }

  async getWait(checkpointId: string): Promise<SecurityWait | null> {
    for (const airport of Object.values(seed.airports)) {
      const found = airport.securityCheckpoints.find((c) => c.checkpointId === checkpointId);
      if (found) return found;
    }
    return null;
  }
}
