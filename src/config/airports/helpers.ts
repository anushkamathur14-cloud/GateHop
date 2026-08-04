import type {
  AirportCode,
  MapEdge,
  MapNode,
  NodeType,
  PointOfInterest,
  PoiCategory,
} from "@/domain/schemas";

export type ArrivalAnchorRule = {
  arrivalMode: string;
  preferredNodeId: string;
  notes: string;
  requiresTrainTransfer?: boolean;
  trainStationNodeId?: string;
};

export type AirportRules = {
  code: AirportCode;
  name: string;
  city: string;
  terminals: string[];
  concourses: string[];
  arrivalAnchors: ArrivalAnchorRule[];
  internationalNotes?: string;
  transitName: string;
};

export function node(
  airportCode: AirportCode,
  id: string,
  type: NodeType,
  label: string,
  opts: {
    terminal?: string;
    concourse?: string;
    floor?: number;
    x: number;
    y: number;
    zoneId: string;
    accessible?: boolean;
    metadata?: Record<string, unknown>;
  },
): MapNode {
  return {
    id: `${airportCode}-${id}`,
    airportCode,
    type,
    label,
    terminal: opts.terminal,
    concourse: opts.concourse,
    floor: opts.floor ?? 1,
    x: opts.x,
    y: opts.y,
    zoneId: opts.zoneId,
    accessible: opts.accessible ?? true,
    metadata: opts.metadata,
  };
}

export function edge(
  airportCode: AirportCode,
  from: string,
  to: string,
  meters: number,
  opts: Partial<Omit<MapEdge, "id" | "airportCode" | "fromNodeId" | "toNodeId" | "distanceMeters" | "expectedSeconds">> & {
    expectedSeconds?: number;
  } = {},
): MapEdge {
  const fromId = from.startsWith(airportCode) ? from : `${airportCode}-${from}`;
  const toId = to.startsWith(airportCode) ? to : `${airportCode}-${to}`;
  const expectedSeconds = opts.expectedSeconds ?? Math.round(meters / 1.3);
  return {
    id: `${fromId}__${toId}`,
    airportCode,
    fromNodeId: fromId,
    toNodeId: toId,
    distanceMeters: meters,
    expectedSeconds,
    floorChange: opts.floorChange ?? false,
    securityBoundary: opts.securityBoundary ?? false,
    accessible: opts.accessible ?? true,
    operatingHours: opts.operatingHours,
    requiresTrain: opts.requiresTrain ?? false,
    trainFrequencySeconds: opts.trainFrequencySeconds,
    temporarilyClosed: opts.temporarilyClosed ?? false,
    congestionMultiplier: opts.congestionMultiplier ?? 1,
    sourceConfidence: opts.sourceConfidence ?? 1,
    bidirectional: opts.bidirectional ?? true,
  };
}

export function gateNodes(
  airportCode: AirportCode,
  concourse: string,
  terminal: string,
  count: number,
  startX: number,
  y: number,
  floor = 2,
): MapNode[] {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    const label = `${concourse}${n}`;
    return node(airportCode, `gate-${label}`, "gate", `Gate ${label}`, {
      terminal,
      concourse,
      floor,
      x: Math.min(95, startX + i * (8 / Math.max(count / 5, 1))),
      y: y + (i % 2) * 3,
      zoneId: `${concourse.toLowerCase()}-gates`,
    });
  });
}

export function linkGates(
  airportCode: AirportCode,
  gates: MapNode[],
  metersBetween = 45,
): MapEdge[] {
  const edges: MapEdge[] = [];
  for (let i = 0; i < gates.length - 1; i++) {
    edges.push(
      edge(
        airportCode,
        gates[i].id.replace(`${airportCode}-`, ""),
        gates[i + 1].id.replace(`${airportCode}-`, ""),
        metersBetween,
      ),
    );
  }
  return edges;
}

type PoiSeed = {
  id: string;
  name: string;
  category: PoiCategory;
  terminal: string;
  concourse?: string;
  floor?: number;
  x: number;
  y: number;
  beforeSecurity: boolean;
  dietary?: string[];
  tags?: string[];
  service?: number;
  mobile?: boolean;
};

export function poisFromSeed(airportCode: AirportCode, seeds: PoiSeed[]): PointOfInterest[] {
  return seeds.map((s) => ({
    id: `${airportCode}-poi-${s.id}`,
    airportCode,
    nodeId: `${airportCode}-${s.id}`,
    name: s.name,
    category: s.category,
    terminal: s.terminal,
    concourse: s.concourse,
    floor: s.floor ?? 2,
    x: s.x,
    y: s.y,
    beforeSecurity: s.beforeSecurity,
    openNow: true,
    hoursLabel: "06:00–22:00",
    dietary: s.dietary ?? [],
    tags: s.tags ?? [],
    averageServiceMinutes: s.service ?? 10,
    mobileOrdering: s.mobile ?? false,
    qualityScore: 0.65 + (s.id.length % 30) / 100,
    isSampleMerchant: ["restaurant", "coffee", "retail", "lounge"].includes(s.category),
    description: s.name.includes("Sample") || s.name.includes("Demo")
      ? "Sample merchant for demo purposes."
      : undefined,
    temporarilyClosed: false,
  }));
}

export function poiNodesFromSeed(airportCode: AirportCode, seeds: PoiSeed[]): MapNode[] {
  return seeds.map((s) => {
    const typeMap: Partial<Record<PoiCategory, NodeType>> = {
      restroom: "restroom",
      accessible_restroom: "restroom",
      family_restroom: "restroom",
      restaurant: "restaurant",
      coffee: "restaurant",
      retail: "shop",
      lounge: "lounge",
      elevator: "elevator",
      escalator: "escalator",
      stairs: "stairs",
    };
    return node(airportCode, s.id, typeMap[s.category] ?? "amenity", s.name, {
      terminal: s.terminal,
      concourse: s.concourse,
      floor: s.floor ?? 2,
      x: s.x,
      y: s.y,
      zoneId: `${(s.concourse ?? s.terminal).toLowerCase()}-amenities`,
      accessible: s.category !== "stairs" && s.category !== "escalator",
    });
  });
}
