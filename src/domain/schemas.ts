import { z } from "zod";

export const AirportCodeSchema = z.enum(["SEA", "ORD", "ATL"]);
export type AirportCode = z.infer<typeof AirportCodeSchema>;

export const UserRoleSchema = z.enum([
  "traveler",
  "registered_traveler",
  "retail_partner",
  "moderator",
]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const NodeTypeSchema = z.enum([
  "entrance",
  "transit_station",
  "curb_door",
  "parking",
  "checkpoint",
  "gate",
  "concourse_connector",
  "airport_train_station",
  "elevator",
  "escalator",
  "stairs",
  "restroom",
  "restaurant",
  "shop",
  "lounge",
  "amenity",
]);
export type NodeType = z.infer<typeof NodeTypeSchema>;

export const ArrivalModeSchema = z.enum([
  "public_transit",
  "rideshare",
  "dropoff",
  "parking",
  "already_inside",
]);
export type ArrivalMode = z.infer<typeof ArrivalModeSchema>;

export const SecurityPreferenceSchema = z.enum([
  "standard",
  "precheck",
  "clear",
  "accessible",
]);
export type SecurityPreference = z.infer<typeof SecurityPreferenceSchema>;

export const FlightStatusSchema = z.enum([
  "scheduled",
  "on_time",
  "delayed",
  "boarding",
  "gate_changed",
  "terminal_changed",
  "cancelled",
  "departed",
  "landed",
]);
export type FlightStatus = z.infer<typeof FlightStatusSchema>;

export const ReportCategorySchema = z.enum([
  "restroom_closed",
  "store_closed",
  "restaurant_closed",
  "construction",
  "corridor_blocked",
  "escalator_unavailable",
  "elevator_unavailable",
  "moving_walkway_unavailable",
  "long_security_line",
  "incorrect_hours",
  "gate_congestion",
  "map_incorrect",
  "other",
]);
export type ReportCategory = z.infer<typeof ReportCategorySchema>;

export const ReportStatusSchema = z.enum([
  "pending",
  "confirmed",
  "verified",
  "rejected",
  "resolved",
  "expired",
]);
export type ReportStatus = z.infer<typeof ReportStatusSchema>;

export const SourceTypeSchema = z.enum([
  "demo",
  "community",
  "official",
  "provider",
  "admin",
]);
export type SourceType = z.infer<typeof SourceTypeSchema>;

export const MapNodeSchema = z.object({
  id: z.string(),
  airportCode: AirportCodeSchema,
  type: NodeTypeSchema,
  label: z.string(),
  terminal: z.string().optional(),
  concourse: z.string().optional(),
  floor: z.number(),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  zoneId: z.string(),
  accessible: z.boolean().default(true),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type MapNode = z.infer<typeof MapNodeSchema>;

export const MapEdgeSchema = z.object({
  id: z.string(),
  airportCode: AirportCodeSchema,
  fromNodeId: z.string(),
  toNodeId: z.string(),
  distanceMeters: z.number().positive(),
  expectedSeconds: z.number().positive(),
  floorChange: z.boolean().default(false),
  securityBoundary: z.boolean().default(false),
  accessible: z.boolean().default(true),
  operatingHours: z
    .object({
      open: z.string(),
      close: z.string(),
    })
    .optional(),
  requiresTrain: z.boolean().default(false),
  trainFrequencySeconds: z.number().optional(),
  temporarilyClosed: z.boolean().default(false),
  congestionMultiplier: z.number().default(1),
  sourceConfidence: z.number().min(0).max(1).default(1),
  bidirectional: z.boolean().default(true),
});
export type MapEdge = z.infer<typeof MapEdgeSchema>;

export const NormalizedFlightSchema = z.object({
  providerFlightId: z.string(),
  airlineCode: z.string(),
  flightNumber: z.string(),
  origin: AirportCodeSchema,
  destination: z.string(),
  scheduledDeparture: z.string(),
  estimatedDeparture: z.string(),
  scheduledArrival: z.string().optional(),
  estimatedArrival: z.string().optional(),
  status: FlightStatusSchema,
  terminal: z.string().nullable(),
  concourse: z.string().nullable(),
  gate: z.string().nullable(),
  previousGate: z.string().nullable().optional(),
  baggageClaim: z.string().nullable().optional(),
  lastUpdated: z.string(),
  providerName: z.string(),
  isDemo: z.boolean(),
});
export type NormalizedFlight = z.infer<typeof NormalizedFlightSchema>;

export const SecurityWaitSchema = z.object({
  airport: AirportCodeSchema,
  checkpointId: z.string(),
  checkpointName: z.string(),
  standardWaitMinutes: z.number(),
  precheckWaitMinutes: z.number(),
  clearWaitMinutes: z.number(),
  openStatus: z.enum(["open", "closed", "limited"]),
  lastUpdated: z.string(),
  sourceType: SourceTypeSchema,
  confidence: z.number().min(0).max(1),
  supportsPrecheck: z.boolean().default(true),
  supportsClear: z.boolean().default(false),
  accessible: z.boolean().default(true),
});
export type SecurityWait = z.infer<typeof SecurityWaitSchema>;

export const PoiCategorySchema = z.enum([
  "restroom",
  "accessible_restroom",
  "family_restroom",
  "restaurant",
  "coffee",
  "retail",
  "lounge",
  "charging",
  "water",
  "nursing",
  "pet_relief",
  "elevator",
  "escalator",
  "stairs",
  "gate",
  "checkpoint",
  "other",
]);
export type PoiCategory = z.infer<typeof PoiCategorySchema>;

export const PointOfInterestSchema = z.object({
  id: z.string(),
  airportCode: AirportCodeSchema,
  nodeId: z.string(),
  name: z.string(),
  category: PoiCategorySchema,
  terminal: z.string().optional(),
  concourse: z.string().optional(),
  floor: z.number(),
  x: z.number(),
  y: z.number(),
  beforeSecurity: z.boolean(),
  openNow: z.boolean(),
  hoursLabel: z.string(),
  dietary: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  averageServiceMinutes: z.number().default(10),
  mobileOrdering: z.boolean().default(false),
  qualityScore: z.number().min(0).max(1).default(0.7),
  isSampleMerchant: z.boolean().default(true),
  description: z.string().optional(),
  temporarilyClosed: z.boolean().default(false),
});
export type PointOfInterest = z.infer<typeof PointOfInterestSchema>;

export const AirportFactSchema = z.object({
  id: z.string(),
  airportCode: AirportCodeSchema,
  headline: z.string(),
  factText: z.string(),
  category: z.string(),
  sourceName: z.string(),
  sourceReference: z.string(),
  verificationStatus: z.enum(["draft", "reviewed", "published"]),
  lastReviewedDate: z.string(),
  relatedLocationId: z.string().optional(),
});
export type AirportFact = z.infer<typeof AirportFactSchema>;

export const CommunityReportSchema = z.object({
  id: z.string(),
  airportCode: AirportCodeSchema,
  terminal: z.string().optional(),
  concourse: z.string().optional(),
  nodeId: z.string().optional(),
  poiId: z.string().optional(),
  category: ReportCategorySchema,
  description: z.string(),
  status: ReportStatusSchema,
  confidenceScore: z.number(),
  createdAt: z.string(),
  expiresAt: z.string().nullable(),
  confirmationCount: z.number().default(0),
  rejectionCount: z.number().default(0),
  moderatorVerified: z.boolean().default(false),
  officialVerified: z.boolean().default(false),
  anonymous: z.boolean().default(true),
  userId: z.string().optional(),
  photoUrl: z.string().optional(),
  currentlyHere: z.boolean().default(false),
});
export type CommunityReport = z.infer<typeof CommunityReportSchema>;

export const CampaignSchema = z.object({
  id: z.string(),
  merchantLocationId: z.string(),
  name: z.string(),
  airportCode: AirportCodeSchema,
  terminal: z.string().optional(),
  concourse: z.string().optional(),
  zoneIds: z.array(z.string()).default([]),
  categories: z.array(z.string()).default([]),
  startDate: z.string(),
  endDate: z.string(),
  activeHours: z.object({ start: z.string(), end: z.string() }),
  daysOfWeek: z.array(z.number()).default([0, 1, 2, 3, 4, 5, 6]),
  message: z.string(),
  offer: z.string(),
  maxDetourMinutes: z.number(),
  minMinutesBeforeBoarding: z.number(),
  dailyBudget: z.number(),
  bid: z.number(),
  destinationPage: z.string().optional(),
  flightType: z.enum(["any", "domestic", "international"]).default("any"),
  active: z.boolean().default(true),
});
export type Campaign = z.infer<typeof CampaignSchema>;

export const MerchantLocationSchema = z.object({
  id: z.string(),
  merchantId: z.string(),
  name: z.string(),
  airportCode: AirportCodeSchema,
  terminal: z.string(),
  concourse: z.string().optional(),
  poiId: z.string(),
  hours: z.string(),
  categories: z.array(z.string()),
  dietary: z.array(z.string()).default([]),
  mobileOrdering: z.boolean().default(false),
  averageServiceMinutes: z.number().default(10),
  temporarilyClosed: z.boolean().default(false),
  logoUrl: z.string().optional(),
});
export type MerchantLocation = z.infer<typeof MerchantLocationSchema>;

export const OfficialDisruptionSchema = z.object({
  id: z.string(),
  airportCode: AirportCodeSchema,
  title: z.string(),
  description: z.string(),
  affectedNodeIds: z.array(z.string()).default([]),
  affectedEdgeIds: z.array(z.string()).default([]),
  startsAt: z.string(),
  endsAt: z.string().nullable(),
  status: z.enum(["active", "resolved"]),
});
export type OfficialDisruption = z.infer<typeof OfficialDisruptionSchema>;

export const UserPreferencesSchema = z.object({
  userId: z.string(),
  dietary: z.array(z.string()).default([]),
  accessibilityNeeds: z.boolean().default(false),
  personalizedSponsoredDisabled: z.boolean().default(false),
  securityPreference: SecurityPreferenceSchema.default("standard"),
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const REPORT_EXPIRY_HOURS: Record<ReportCategory, number | null> = {
  restroom_closed: 3,
  store_closed: 3,
  restaurant_closed: 3,
  construction: 48,
  corridor_blocked: 6,
  escalator_unavailable: 6,
  elevator_unavailable: 6,
  moving_walkway_unavailable: 6,
  long_security_line: 0.5,
  incorrect_hours: 12,
  gate_congestion: 0.5,
  map_incorrect: 24,
  other: 6,
};
