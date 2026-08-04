import type { SecurityWait, AirportCode } from "@/domain/schemas";

export interface SecurityWaitProvider {
  readonly providerName: string;
  getWaits(airport: AirportCode): Promise<SecurityWait[]>;
  getWait(checkpointId: string): Promise<SecurityWait | null>;
  updateWait?(checkpointId: string, patch: Partial<SecurityWait>): Promise<SecurityWait>;
}
