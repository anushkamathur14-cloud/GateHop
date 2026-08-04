import { describe, expect, it } from "vitest";
import { seaAirport } from "@/config/airports/sea";
import {
  compareCheckpoints,
  detourSeconds,
  findRoute,
  withClosedEdges,
} from "@/lib/routing/engine";

const nodes = seaAirport.nodes;
const edges = seaAirport.edges;

describe("routing engine", () => {
  it("routes public transit arrival from Link to a gate", () => {
    const start = "SEA-link-light-rail";
    const gate = nodes.find((n) => n.type === "gate")!.id;
    const route = findRoute(nodes, edges, start, gate);
    expect(route.found).toBe(true);
    expect(route.path[0]).toBe(start);
    expect(route.path.at(-1)).toBe(gate);
    expect(route.path.some((id) => id.includes("garage-walkway") || id.includes("checkpoint"))).toBe(
      true,
    );
  });

  it("reroutes after a closed corridor", () => {
    const start = "SEA-link-light-rail";
    const gate = nodes.find((n) => n.label === "Gate A1")!.id;
    const base = findRoute(nodes, edges, start, gate);
    expect(base.found).toBe(true);
    // Close the primary Link→garage walkway; alternate landside edges remain.
    const closedId = "SEA-link-light-rail__SEA-garage-walkway";
    expect(base.legs.some((l) => l.edgeId === closedId)).toBe(true);
    const closedEdges = withClosedEdges(edges, [closedId]);
    const alt = findRoute(nodes, closedEdges, start, gate);
    expect(alt.found).toBe(true);
    expect(alt.legs.every((l) => l.edgeId !== closedId)).toBe(true);
  });

  it("supports accessible routing by avoiding inaccessible edges", () => {
    const start = "SEA-departures-curb";
    const gate = nodes.find((n) => n.type === "gate")!.id;
    const stairsEdge = edges.find((e) => {
      const from = nodes.find((n) => n.id === e.fromNodeId);
      const to = nodes.find((n) => n.id === e.toNodeId);
      return from?.type === "stairs" || to?.type === "stairs" || !e.accessible;
    });
    const patched = edges.map((e) =>
      e.id === stairsEdge?.id || e.id.endsWith("checkpoint-1__SEA-main-terminal")
        ? { ...e, accessible: false }
        : e,
    );
    const accessible = findRoute(nodes, patched, start, gate, { accessibleOnly: true });
    expect(accessible.found).toBe(true);
    expect(
      accessible.legs.every((l) => {
        const edge = patched.find((e) => e.id === l.edgeId);
        return edge?.accessible !== false;
      }),
    ).toBe(true);
  });

  it("compares checkpoints and picks a faster option", () => {
    const start = "SEA-link-light-rail";
    const gate = nodes.find((n) => n.type === "gate")!.id;
    const result = compareCheckpoints({
      nodes,
      edges,
      startId: start,
      gateId: gate,
      checkpoints: [
        { id: "SEA-checkpoint-1", waitSeconds: 60 * 90, open: true, accessible: true },
        { id: "SEA-checkpoint-2", waitSeconds: 60 * 2, open: true, accessible: true },
        { id: "SEA-checkpoint-3", waitSeconds: 60 * 120, open: true, accessible: true },
      ],
    });
    expect(result.bestId).toBe("SEA-checkpoint-2");
    expect(result.rankings[0].totalSeconds).toBeLessThan(result.rankings[1].totalSeconds);
  });

  it("recalculates when the gate changes", () => {
    const start = "SEA-garage-walkway";
    const gateA = nodes.find((n) => n.label === "Gate A1")!.id;
    const gateN = nodes.find((n) => n.label.startsWith("Gate N"))!.id;
    const routeA = findRoute(nodes, edges, start, gateA);
    const routeN = findRoute(nodes, edges, start, gateN);
    expect(routeA.found && routeN.found).toBe(true);
    expect(routeA.path.at(-1)).not.toBe(routeN.path.at(-1));
  });

  it("calculates retail detour time", () => {
    const start = "SEA-main-terminal";
    const gate = nodes.find((n) => n.type === "gate")!.id;
    const poi = nodes.find((n) => n.type === "restaurant" || n.type === "shop")!.id;
    const detour = detourSeconds(nodes, edges, start, poi, gate);
    expect(detour.feasible).toBe(true);
    expect(detour.viaSeconds).toBeGreaterThanOrEqual(detour.baseSeconds);
    expect(detour.detourSeconds).toBeGreaterThanOrEqual(0);
  });
});
