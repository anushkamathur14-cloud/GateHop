import { seed } from "@/data/seed";
import type { AirportCode, SecurityWait } from "@/domain/schemas";
import type { SecurityWaitProvider } from "./types";

/** Admin-editable waits stored in memory (demo) or later in Supabase. */
const overrides = new Map<string, SecurityWait>();

export class ManualAdminSecurityWaitProvider implements SecurityWaitProvider {
  readonly providerName = "ManualAdminSecurityWaitProvider";

  async getWaits(airport: AirportCode): Promise<SecurityWait[]> {
    const base = Object.values(seed.airports)
      .filter((a) => a.rules.code === airport)
      .flatMap((a) => a.securityCheckpoints);
    return base.map((c) => overrides.get(c.checkpointId) ?? c);
  }

  async getWait(checkpointId: string): Promise<SecurityWait | null> {
    if (overrides.has(checkpointId)) return overrides.get(checkpointId)!;
    for (const airport of Object.values(seed.airports)) {
      const found = airport.securityCheckpoints.find((c) => c.checkpointId === checkpointId);
      if (found) return found;
    }
    return null;
  }

  async updateWait(checkpointId: string, patch: Partial<SecurityWait>): Promise<SecurityWait> {
    const current = await this.getWait(checkpointId);
    if (!current) throw new Error(`Checkpoint ${checkpointId} not found`);
    const next: SecurityWait = {
      ...current,
      ...patch,
      checkpointId,
      lastUpdated: new Date().toISOString(),
      sourceType: "admin",
    };
    overrides.set(checkpointId, next);
    return next;
  }
}

export function resetSecurityOverrides() {
  overrides.clear();
}
