import { atlAirport, ordAirport, seaAirport } from "@/config/airports";
import { analytics, campaigns, merchantLocations } from "./campaigns";
import { facts } from "./facts";
import { flights } from "./flights";
import { disruptions, reports } from "./reports";

export { analytics, campaigns, disruptions, facts, flights, merchantLocations, reports };

export const demoUsers = [
  { email: "traveler@gatehop.demo", password: "demo-traveler-123", role: "registered_traveler" as const },
  { email: "partner@gatehop.demo", password: "demo-partner-123", role: "retail_partner" as const },
  { email: "moderator@gatehop.demo", password: "demo-moderator-123", role: "moderator" as const },
];

export const seed = {
  airports: { SEA: seaAirport, ORD: ordAirport, ATL: atlAirport },
  flights,
  facts,
  reports,
  disruptions,
  campaigns,
  merchantLocations,
  analytics,
  demoUsers,
};
