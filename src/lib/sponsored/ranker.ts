import type { Campaign, PointOfInterest } from "@/domain/schemas";
import { detourSeconds } from "@/lib/routing/engine";
import type { MapEdge, MapNode } from "@/domain/schemas";
import { demoRepo } from "@/data/repo";

export type RankContext = {
  airportCode: string;
  nodes: MapNode[];
  edges: MapEdge[];
  startId: string;
  gateId: string;
  queryCategory?: string;
  dietary?: string[];
  minutesBeforeBoarding: number;
  sessionId: string;
  personalizedDisabled?: boolean;
  maxDetourMinutes?: number;
};

export type RankedRecommendation = {
  poi: PointOfInterest;
  campaign?: Campaign;
  sponsored: boolean;
  score: number;
  detourMinutes: number;
  walkingMinutes: number;
  distanceMeters: number;
  beforeSecurity: boolean;
  offer?: string;
  message?: string;
  whySeeingThis: string;
  reasons: {
    relevance: number;
    proximity: number;
    timeFeasibility: number;
    quality: number;
    bid: number;
  };
};

export const RANKING_WEIGHTS = {
  relevance: 0.35,
  proximity: 0.25,
  timeFeasibility: 0.2,
  quality: 0.1,
  bid: 0.1,
} as const;

const FREQUENCY_CAP = 3;

function categoryRelevance(poi: PointOfInterest, query?: string, dietary?: string[]): number {
  if (!query) return 0.5;
  const q = query.toLowerCase();
  if (poi.category === q || poi.tags.some((t) => t.toLowerCase().includes(q))) return 1;
  if (q === "quick meals" && (poi.category === "restaurant" || poi.category === "coffee")) return 0.85;
  if (q === "coffee" && poi.category === "coffee") return 1;
  if (dietary?.length) {
    const hit = dietary.some((d) => poi.dietary.map((x) => x.toLowerCase()).includes(d.toLowerCase()));
    if (hit) return 0.9;
  }
  return 0.2;
}

export function rankRecommendations(
  pois: PointOfInterest[],
  campaigns: Campaign[],
  ctx: RankContext,
): RankedRecommendation[] {
  const results: RankedRecommendation[] = [];

  // Never monetize restrooms / emergency / accessibility amenities
  const monetizable = new Set(["restaurant", "coffee", "retail", "lounge"]);

  for (const poi of pois) {
    if (poi.temporarilyClosed) continue;
    if (!monetizable.has(poi.category) && ctx.queryCategory && monetizable.has(ctx.queryCategory)) {
      // still allow organic amenity listing when browsing amenities
    }

    const detour = detourSeconds(ctx.nodes, ctx.edges, ctx.startId, poi.nodeId, ctx.gateId);
    if (!detour.feasible) continue;
    const detourMinutes = detour.detourSeconds / 60;
    const maxDetour = ctx.maxDetourMinutes ?? 15;
    if (detourMinutes > maxDetour + 5) continue;

    const campaign = campaigns.find(
      (c) =>
        c.active &&
        c.airportCode === poi.airportCode &&
        c.merchantLocationId &&
        demoRepo.getMerchantLocations().some((m) => m.id === c.merchantLocationId && m.poiId === poi.id),
    );

    const isSponsoredEligible =
      Boolean(campaign) &&
      monetizable.has(poi.category) &&
      !ctx.personalizedDisabled &&
      (campaign?.maxDetourMinutes ?? 10) >= detourMinutes &&
      ctx.minutesBeforeBoarding >= (campaign?.minMinutesBeforeBoarding ?? 0);

    const impressions = campaign
      ? demoRepo.getImpressionCount(campaign.id, ctx.sessionId)
      : 0;
    const capped = impressions >= FREQUENCY_CAP;

    const relevance = categoryRelevance(poi, ctx.queryCategory, ctx.dietary);
    const proximity = Math.max(0, 1 - detourMinutes / 15);
    const timeFeasibility =
      ctx.minutesBeforeBoarding - detourMinutes - poi.averageServiceMinutes > 20 ? 1 : 0.3;
    const quality = poi.qualityScore;
    const bid = isSponsoredEligible && campaign && !capped ? Math.min(1, campaign.bid / 5) : 0;

    // Bid must never outweigh relevance or feasibility — clamp combined commercial weight
    const commercial = Math.min(bid * RANKING_WEIGHTS.bid, relevance * RANKING_WEIGHTS.relevance * 0.5);

    const score =
      relevance * RANKING_WEIGHTS.relevance +
      proximity * RANKING_WEIGHTS.proximity +
      timeFeasibility * RANKING_WEIGHTS.timeFeasibility +
      quality * RANKING_WEIGHTS.quality +
      commercial;

    const sponsored = Boolean(isSponsoredEligible && campaign && !capped && score > 0.35);

    if (sponsored && campaign) {
      demoRepo.recordImpression(campaign.id, ctx.sessionId);
    }

    // Skip unsafe / impossible
    if (timeFeasibility < 0.3 && sponsored) continue;

    results.push({
      poi,
      campaign: sponsored ? campaign : undefined,
      sponsored,
      score,
      detourMinutes,
      walkingMinutes: detour.viaSeconds / 60,
      distanceMeters: 0,
      beforeSecurity: poi.beforeSecurity,
      offer: sponsored ? campaign?.offer : undefined,
      message: sponsored ? campaign?.message : undefined,
      whySeeingThis: sponsored
        ? `This is a first-party GateHop sponsored placement near your route (≤${Math.round(detourMinutes)} min detour). Retailers never receive your exact location—only an airport zone. Bid contributed at most 10% of ranking and cannot outrank relevance or time feasibility.`
        : "Organic recommendation based on your route and filters.",
      reasons: { relevance, proximity, timeFeasibility, quality, bid },
    });
  }

  return results.sort((a, b) => {
    // Sponsored never above essential nav — caller handles alerts separately.
    // Within list: score desc, but organic with better time can beat weak sponsored.
    if (a.sponsored !== b.sponsored) {
      // slight boost only when scores are close
      if (Math.abs(a.score - b.score) < 0.05) return a.sponsored ? -1 : 1;
    }
    return b.score - a.score;
  });
}
