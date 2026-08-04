import type { MapEdge, MapNode } from "@/domain/schemas";

export type RouteOptions = {
  accessibleOnly?: boolean;
  avoidClosed?: boolean;
  checkpointWaitSeconds?: Record<string, number>;
};

export type RouteLeg = {
  fromNodeId: string;
  toNodeId: string;
  edgeId: string;
  seconds: number;
  meters: number;
  requiresTrain: boolean;
  securityBoundary: boolean;
  explanation: string;
};

export type RouteResult = {
  path: string[];
  legs: RouteLeg[];
  totalSeconds: number;
  totalMeters: number;
  explanations: string[];
  found: boolean;
};

type Adj = { to: string; edge: MapEdge; reverse: boolean };

function buildAdjacency(edges: MapEdge[]): Map<string, Adj[]> {
  const adj = new Map<string, Adj[]>();
  const add = (from: string, to: string, edge: MapEdge, reverse: boolean) => {
    const list = adj.get(from) ?? [];
    list.push({ to, edge, reverse });
    adj.set(from, list);
  };
  for (const edge of edges) {
    add(edge.fromNodeId, edge.toNodeId, edge, false);
    if (edge.bidirectional) add(edge.toNodeId, edge.fromNodeId, edge, true);
  }
  return adj;
}

function edgeCost(
  edge: MapEdge,
  opts: RouteOptions,
  checkpointWaitSeconds: Record<string, number>,
  toNodeId: string,
): number | null {
  if ((opts.avoidClosed ?? true) && edge.temporarilyClosed) return null;
  if (opts.accessibleOnly && !edge.accessible) return null;

  let seconds = edge.expectedSeconds * edge.congestionMultiplier;
  if (edge.requiresTrain && edge.trainFrequencySeconds) {
    seconds += edge.trainFrequencySeconds / 2;
  }
  if (edge.securityBoundary) {
    seconds += checkpointWaitSeconds[toNodeId] ?? checkpointWaitSeconds[edge.fromNodeId] ?? 0;
  }
  return seconds;
}

function heuristic(a: MapNode | undefined, b: MapNode | undefined): number {
  if (!a || !b) return 0;
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy) * 8;
}

export function findRoute(
  nodes: MapNode[],
  edges: MapEdge[],
  startId: string,
  goalId: string,
  options: RouteOptions = {},
): RouteResult {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const adj = buildAdjacency(edges);
  const waits = options.checkpointWaitSeconds ?? {};

  if (startId === goalId) {
    return {
      path: [startId],
      legs: [],
      totalSeconds: 0,
      totalMeters: 0,
      explanations: ["You are already at your destination."],
      found: true,
    };
  }

  const open = new Set<string>([startId]);
  const cameFrom = new Map<string, { prev: string; edge: MapEdge }>();
  const gScore = new Map<string, number>([[startId, 0]]);
  const fScore = new Map<string, number>([
    [startId, heuristic(nodeMap.get(startId), nodeMap.get(goalId))],
  ]);

  while (open.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of open) {
      const f = fScore.get(id) ?? Infinity;
      if (f < best) {
        best = f;
        current = id;
      }
    }
    if (!current) break;
    if (current === goalId) {
      return reconstruct(current, cameFrom, waits);
    }
    open.delete(current);
    for (const neighbor of adj.get(current) ?? []) {
      const cost = edgeCost(neighbor.edge, options, waits, neighbor.to);
      if (cost === null) continue;
      const tentative = (gScore.get(current) ?? Infinity) + cost;
      if (tentative < (gScore.get(neighbor.to) ?? Infinity)) {
        cameFrom.set(neighbor.to, { prev: current, edge: neighbor.edge });
        gScore.set(neighbor.to, tentative);
        fScore.set(
          neighbor.to,
          tentative + heuristic(nodeMap.get(neighbor.to), nodeMap.get(goalId)),
        );
        open.add(neighbor.to);
      }
    }
  }

  return {
    path: [],
    legs: [],
    totalSeconds: 0,
    totalMeters: 0,
    explanations: ["No route found with the current constraints."],
    found: false,
  };
}

function reconstruct(
  goalId: string,
  cameFrom: Map<string, { prev: string; edge: MapEdge }>,
  waits: Record<string, number>,
): RouteResult {
  const path: string[] = [goalId];
  const legs: RouteLeg[] = [];
  const explanations: string[] = [];
  let cur = goalId;
  while (cameFrom.has(cur)) {
    const { prev, edge } = cameFrom.get(cur)!;
    path.unshift(prev);
    let seconds = edge.expectedSeconds * edge.congestionMultiplier;
    let explanation = `Walk ${Math.round(edge.distanceMeters)} m`;
    if (edge.requiresTrain) {
      const wait = (edge.trainFrequencySeconds ?? 180) / 2;
      seconds += wait;
      explanation = `Airport train (~${Math.round(wait / 60)} min average wait)`;
      explanations.push(explanation);
    }
    if (edge.securityBoundary) {
      const wait = waits[cur] ?? waits[edge.fromNodeId] ?? 0;
      seconds += wait;
      explanation = `Clear security (~${Math.round(wait / 60)} min wait included)`;
      explanations.push(explanation);
    }
    if (edge.temporarilyClosed) {
      explanations.push("Avoided a closed corridor where possible.");
    }
    legs.unshift({
      fromNodeId: prev,
      toNodeId: cur,
      edgeId: edge.id,
      seconds,
      meters: edge.distanceMeters,
      requiresTrain: edge.requiresTrain,
      securityBoundary: edge.securityBoundary,
      explanation,
    });
    cur = prev;
  }
  if (explanations.length === 0) {
    explanations.push("Fastest available walking route with current waits and closures.");
  }
  return {
    path,
    legs,
    totalSeconds: legs.reduce((s, l) => s + l.seconds, 0),
    totalMeters: legs.reduce((s, l) => s + l.meters, 0),
    explanations,
    found: true,
  };
}

export function compareCheckpoints(params: {
  nodes: MapNode[];
  edges: MapEdge[];
  startId: string;
  gateId: string;
  checkpoints: { id: string; waitSeconds: number; open: boolean; accessible: boolean }[];
  accessibleOnly?: boolean;
}): {
  bestId: string | null;
  rankings: { checkpointId: string; totalSeconds: number; reason: string }[];
} {
  const rankings: { checkpointId: string; totalSeconds: number; reason: string }[] = [];
  for (const cp of params.checkpoints) {
    if (!cp.open) {
      rankings.push({ checkpointId: cp.id, totalSeconds: Infinity, reason: "Closed" });
      continue;
    }
    if (params.accessibleOnly && !cp.accessible) {
      rankings.push({
        checkpointId: cp.id,
        totalSeconds: Infinity,
        reason: "Not accessible",
      });
      continue;
    }
    const toCp = findRoute(params.nodes, params.edges, params.startId, cp.id, {
      accessibleOnly: params.accessibleOnly,
      checkpointWaitSeconds: { [cp.id]: cp.waitSeconds },
    });
    const toGate = findRoute(params.nodes, params.edges, cp.id, params.gateId, {
      accessibleOnly: params.accessibleOnly,
      checkpointWaitSeconds: { [cp.id]: cp.waitSeconds },
    });
    if (!toCp.found || !toGate.found) {
      rankings.push({
        checkpointId: cp.id,
        totalSeconds: Infinity,
        reason: "No connected route",
      });
      continue;
    }
    const total = toCp.totalSeconds + toGate.totalSeconds;
    rankings.push({
      checkpointId: cp.id,
      totalSeconds: total,
      reason: `Walk + ${Math.round(cp.waitSeconds / 60)} min wait + walk to gate`,
    });
  }
  rankings.sort((a, b) => a.totalSeconds - b.totalSeconds);
  return { bestId: rankings[0]?.totalSeconds === Infinity ? null : rankings[0]?.checkpointId ?? null, rankings };
}

export function detourSeconds(
  nodes: MapNode[],
  edges: MapEdge[],
  startId: string,
  viaId: string,
  goalId: string,
  options: RouteOptions = {},
): { detourSeconds: number; baseSeconds: number; viaSeconds: number; feasible: boolean } {
  const base = findRoute(nodes, edges, startId, goalId, options);
  const via = (() => {
    const a = findRoute(nodes, edges, startId, viaId, options);
    const b = findRoute(nodes, edges, viaId, goalId, options);
    if (!a.found || !b.found) return { found: false, totalSeconds: Infinity };
    return { found: true, totalSeconds: a.totalSeconds + b.totalSeconds };
  })();
  if (!base.found || !via.found) {
    return { detourSeconds: Infinity, baseSeconds: base.totalSeconds, viaSeconds: via.totalSeconds, feasible: false };
  }
  return {
    detourSeconds: Math.max(0, via.totalSeconds - base.totalSeconds),
    baseSeconds: base.totalSeconds,
    viaSeconds: via.totalSeconds,
    feasible: true,
  };
}

export function withClosedEdges(edges: MapEdge[], closedEdgeIds: string[]): MapEdge[] {
  const set = new Set(closedEdgeIds);
  return edges.map((e) => (set.has(e.id) ? { ...e, temporarilyClosed: true } : e));
}
