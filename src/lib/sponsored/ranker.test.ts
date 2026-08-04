import { describe, expect, it } from "vitest";
import { seaAirport } from "@/config/airports/sea";
import { campaigns } from "@/data/seed/campaigns";
import { RANKING_WEIGHTS, rankRecommendations } from "./ranker";

const context = {
  airportCode: "SEA",
  nodes: seaAirport.nodes,
  edges: seaAirport.edges,
  startId: "SEA-checkpoint-1",
  gateId: "SEA-gate-A1",
  minutesBeforeBoarding: 90,
  sessionId: "ranker-test",
};

describe("rankRecommendations", () => {
  it("uses the documented scoring weights", () => {
    expect(RANKING_WEIGHTS).toEqual({
      relevance: 0.35,
      proximity: 0.25,
      timeFeasibility: 0.2,
      quality: 0.1,
      bid: 0.1,
    });
    expect(Object.values(RANKING_WEIGHTS).reduce((total, weight) => total + weight, 0)).toBe(1);
  });

  it("never labels restrooms as sponsored", () => {
    const restroom = seaAirport.pois.find((poi) => poi.category === "restroom");
    expect(restroom).toBeDefined();
    const results = rankRecommendations([restroom!], campaigns, context);
    expect(results).toHaveLength(1);
    expect(results[0].sponsored).toBe(false);
    expect(results[0].campaign).toBeUndefined();
    expect(results[0].reasons.bid).toBe(0);
  });
});
