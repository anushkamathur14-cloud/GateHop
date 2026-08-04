import { ManualAdminSecurityWaitProvider } from "./admin";
import { MockSecurityWaitProvider } from "./mock";
import type { SecurityWaitProvider } from "./types";

let singleton: SecurityWaitProvider | null = null;

export function getSecurityWaitProvider(): SecurityWaitProvider {
  if (!singleton) {
    // Prefer admin-capable provider so moderators can edit waits in demo mode.
    singleton = new ManualAdminSecurityWaitProvider();
  }
  return singleton;
}

export function getMockSecurityWaitProvider(): SecurityWaitProvider {
  return new MockSecurityWaitProvider();
}

export type { SecurityWaitProvider } from "./types";
