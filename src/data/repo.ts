import { seed } from "@/data/seed";
import type {
  AirportCode,
  AirportFact,
  Campaign,
  CommunityReport,
  MerchantLocation,
  OfficialDisruption,
  PointOfInterest,
  ReportCategory,
  ReportStatus,
} from "@/domain/schemas";
import { REPORT_EXPIRY_HOURS as EXPIRY } from "@/domain/schemas";

function hasSupabase() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/** In-memory mutable store for demo mode writes. */
const store = {
  reports: [...seed.reports] as CommunityReport[],
  disruptions: [...seed.disruptions] as OfficialDisruption[],
  facts: [...seed.facts] as AirportFact[],
  campaigns: [...seed.campaigns] as Campaign[],
  merchantLocations: [...seed.merchantLocations] as MerchantLocation[],
  closedEdgeIds: new Set<string>(),
  closedPoiIds: new Set<string>(),
  bookmarks: new Map<string, string[]>(),
  savedTrips: new Map<string, unknown[]>(),
  preferences: new Map<string, { dietary: string[]; accessibilityNeeds: boolean; personalizedSponsoredDisabled: boolean }>(),
  privacyRequests: [] as { userId: string; type: string; at: string }[],
  impressionCounts: new Map<string, number>(),
};

export function isDemoDataMode() {
  return !hasSupabase() || process.env.NEXT_PUBLIC_DATA_MODE === "demo";
}

export const demoRepo = {
  getAirport(code: AirportCode) {
    return seed.airports[code];
  },
  listAirports() {
    return Object.values(seed.airports).map((a) => a.rules);
  },
  getNodes(code: AirportCode) {
    return seed.airports[code].nodes;
  },
  getEdges(code: AirportCode) {
    return seed.airports[code].edges.map((e) =>
      store.closedEdgeIds.has(e.id) ? { ...e, temporarilyClosed: true } : e,
    );
  },
  getPois(code: AirportCode): PointOfInterest[] {
    return seed.airports[code].pois.map((p) =>
      store.closedPoiIds.has(p.id) ? { ...p, temporarilyClosed: true, openNow: false } : p,
    );
  },
  getFacts(code?: AirportCode) {
    return code ? store.facts.filter((f) => f.airportCode === code) : store.facts;
  },
  updateFact(id: string, patch: Partial<AirportFact>) {
    store.facts = store.facts.map((f) => (f.id === id ? { ...f, ...patch } : f));
    return store.facts.find((f) => f.id === id);
  },
  getReports(filters?: { airport?: AirportCode; status?: ReportStatus }) {
    return store.reports.filter((r) => {
      if (filters?.airport && r.airportCode !== filters.airport) return false;
      if (filters?.status && r.status !== filters.status) return false;
      return true;
    });
  },
  addReport(input: Omit<CommunityReport, "id" | "createdAt" | "expiresAt" | "confidenceScore" | "confirmationCount" | "rejectionCount" | "status" | "moderatorVerified" | "officialVerified" | "anonymous" | "currentlyHere"> & Partial<Pick<CommunityReport, "anonymous" | "currentlyHere">> & { status?: ReportStatus }) {
    const hours = EXPIRY[input.category as ReportCategory];
    const createdAt = new Date();
    const expiresAt =
      hours === null
        ? null
        : new Date(createdAt.getTime() + hours * 3600_000).toISOString();

    // Duplicate prevention near same POI within 30 minutes
    const dup = store.reports.find((r) => {
      if (r.category !== input.category) return false;
      if (input.poiId && r.poiId === input.poiId) {
        return Date.now() - new Date(r.createdAt).getTime() < 30 * 60_000;
      }
      if (input.nodeId && r.nodeId === input.nodeId) {
        return Date.now() - new Date(r.createdAt).getTime() < 30 * 60_000;
      }
      return false;
    });
    if (dup) return { report: dup, duplicate: true };

    const report: CommunityReport = {
      id: `report-${Date.now()}`,
      airportCode: input.airportCode,
      terminal: input.terminal,
      concourse: input.concourse,
      nodeId: input.nodeId,
      poiId: input.poiId,
      category: input.category,
      description: input.description,
      status: input.status ?? "pending",
      confidenceScore: input.currentlyHere ? 0.6 : 0.4,
      createdAt: createdAt.toISOString(),
      expiresAt,
      confirmationCount: 0,
      rejectionCount: 0,
      moderatorVerified: false,
      officialVerified: false,
      anonymous: input.anonymous ?? true,
      userId: input.userId,
      photoUrl: input.photoUrl,
      currentlyHere: input.currentlyHere ?? false,
    };
    store.reports.unshift(report);
    return { report, duplicate: false };
  },
  confirmReport(id: string, vote: "still" | "resolved" | "incorrect") {
    const report = store.reports.find((r) => r.id === id);
    if (!report) return null;
    if (vote === "still") {
      report.confirmationCount += 1;
      report.confidenceScore = Math.min(1, report.confidenceScore + 0.1);
      report.status = "confirmed";
    } else if (vote === "resolved") {
      report.status = "resolved";
    } else {
      report.rejectionCount += 1;
      report.confidenceScore = Math.max(0, report.confidenceScore - 0.2);
      if (report.rejectionCount >= 3) report.status = "rejected";
    }
    return report;
  },
  moderateReport(id: string, status: ReportStatus) {
    const report = store.reports.find((r) => r.id === id);
    if (!report) return null;
    report.status = status;
    report.moderatorVerified = status === "verified";
    return report;
  },
  getDisruptions(airport?: AirportCode) {
    return airport
      ? store.disruptions.filter((d) => d.airportCode === airport)
      : store.disruptions;
  },
  addDisruption(d: OfficialDisruption) {
    store.disruptions.unshift(d);
    d.affectedEdgeIds.forEach((id) => store.closedEdgeIds.add(id));
    return d;
  },
  closeEdge(edgeId: string, closed: boolean) {
    if (closed) store.closedEdgeIds.add(edgeId);
    else store.closedEdgeIds.delete(edgeId);
  },
  closePoi(poiId: string, closed: boolean) {
    if (closed) store.closedPoiIds.add(poiId);
    else store.closedPoiIds.delete(poiId);
  },
  getCampaigns() {
    return store.campaigns;
  },
  upsertCampaign(c: Campaign) {
    const idx = store.campaigns.findIndex((x) => x.id === c.id);
    if (idx >= 0) store.campaigns[idx] = c;
    else store.campaigns.push(c);
    return c;
  },
  getMerchantLocations() {
    return store.merchantLocations;
  },
  upsertMerchantLocation(m: MerchantLocation) {
    const idx = store.merchantLocations.findIndex((x) => x.id === m.id);
    if (idx >= 0) store.merchantLocations[idx] = m;
    else store.merchantLocations.push(m);
    return m;
  },
  getAnalytics() {
    return seed.analytics;
  },
  recordImpression(campaignId: string, sessionId: string) {
    const key = `${sessionId}:${campaignId}`;
    const count = store.impressionCounts.get(key) ?? 0;
    store.impressionCounts.set(key, count + 1);
    return count + 1;
  },
  getImpressionCount(campaignId: string, sessionId: string) {
    return store.impressionCounts.get(`${sessionId}:${campaignId}`) ?? 0;
  },
  setPreferences(userId: string, prefs: { dietary?: string[]; accessibilityNeeds?: boolean; personalizedSponsoredDisabled?: boolean }) {
    const cur = store.preferences.get(userId) ?? {
      dietary: [],
      accessibilityNeeds: false,
      personalizedSponsoredDisabled: false,
    };
    const next = { ...cur, ...prefs };
    store.preferences.set(userId, next);
    return next;
  },
  getPreferences(userId: string) {
    return (
      store.preferences.get(userId) ?? {
        dietary: [],
        accessibilityNeeds: false,
        personalizedSponsoredDisabled: false,
      }
    );
  },
  requestDataDeletion(userId: string) {
    store.privacyRequests.push({ userId, type: "delete", at: new Date().toISOString() });
    store.preferences.delete(userId);
    store.bookmarks.delete(userId);
    store.savedTrips.delete(userId);
  },
  demoUsers: seed.demoUsers,
};

export type DemoRepo = typeof demoRepo;
