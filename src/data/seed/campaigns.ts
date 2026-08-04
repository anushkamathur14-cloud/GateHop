import type { Campaign, MerchantLocation } from "@/domain/schemas";

const today = new Date().toISOString().slice(0, 10);
const merchant = (
  id: string, airportCode: "SEA" | "ORD" | "ATL", terminal: string, concourse: string, poiId: string,
): MerchantLocation => ({
  id, merchantId: `sample-merchant-${id}`, name: `Sample ${concourse} Market`, airportCode, terminal, concourse,
  poiId, hours: "06:00–22:00", categories: ["coffee", "retail"], dietary: ["vegetarian"],
  mobileOrdering: true, averageServiceMinutes: 8, temporarilyClosed: false,
});

export const merchantLocations: MerchantLocation[] = [
  merchant("sea-a", "SEA", "Main Terminal", "A", "SEA-poi-a-coffee"),
  merchant("sea-c", "SEA", "Main Terminal", "C", "SEA-poi-c-restaurant"),
  merchant("sea-n", "SEA", "Main Terminal", "N", "SEA-poi-n-retail"),
  merchant("sea-s", "SEA", "Main Terminal", "S", "SEA-poi-s-coffee"),
  merchant("ord-t1", "ORD", "T1", "T1", "ORD-poi-t1-coffee"),
  merchant("ord-t2", "ORD", "T2", "T2", "ORD-poi-t2-restaurant"),
  merchant("ord-t3", "ORD", "T3", "T3", "ORD-poi-t3-retail"),
  merchant("ord-t5", "ORD", "T5", "T5", "ORD-poi-t5-coffee"),
  merchant("atl-a", "ATL", "Domestic Terminal", "A", "ATL-poi-a-coffee"),
  merchant("atl-b", "ATL", "Domestic Terminal", "B", "ATL-poi-b-restaurant"),
  merchant("atl-d", "ATL", "Domestic Terminal", "D", "ATL-poi-d-retail"),
  merchant("atl-f", "ATL", "International Terminal", "F", "ATL-poi-f-coffee"),
];

export const campaigns: Campaign[] = merchantLocations.map((location, index) => {
  const concourse = location.concourse ?? location.terminal;
  return {
    id: `campaign-${location.id}`,
    merchantLocationId: location.id,
    name: `Sample ${concourse} Connection Offer`,
    airportCode: location.airportCode,
    terminal: location.terminal,
    concourse,
    zoneIds: [`${concourse.toLowerCase()}-gates`],
    categories: location.categories,
    startDate: today,
    endDate: "2026-12-31",
    activeHours: { start: "06:00", end: "22:00" },
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    message: `Sample merchant offer near ${concourse}.`,
    offer: `${10 + (index % 3) * 5}% off a qualifying purchase`,
    maxDetourMinutes: 8,
    minMinutesBeforeBoarding: 25,
    dailyBudget: 75 + index * 5,
    bid: 1.5 + index / 10,
    destinationPage: `/demo/merchants/${location.id}`,
    flightType: concourse === "F" || concourse === "T5" ? "international" : "domestic",
    active: true,
  };
});

export const analytics = {
  isSynthetic: true,
  generatedAt: new Date().toISOString(),
  summary: {
    campaignImpressions: 18_420,
    campaignEngagements: 2_980,
    campaignConversions: 624,
    conversionRate: 0.034,
    estimatedAttributedRevenue: 12_860,
  },
  byAirport: {
    SEA: { impressions: 6120, engagements: 1010, conversions: 214 },
    ORD: { impressions: 6480, engagements: 1020, conversions: 211 },
    ATL: { impressions: 5820, engagements: 950, conversions: 199 },
  },
};
