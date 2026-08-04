import type { MapEdge, MapNode, SecurityWait } from "@/domain/schemas";
import {
  edge,
  gateNodes,
  linkGates,
  node,
  poiNodesFromSeed,
  poisFromSeed,
  type AirportRules,
} from "./helpers";

const code = "SEA" as const;
const concourses = ["A", "B", "C", "D", "N", "S"] as const;
const gateGroups = concourses.map((concourse, index) =>
  gateNodes(code, concourse, "Main Terminal", 4, 20 + index * 11, 55 + (index % 2) * 20),
);
const gates = gateGroups.flat();
const poiCategories = [
  "restroom", "accessible_restroom", "coffee", "restaurant", "retail",
  "charging", "water", "nursing", "pet_relief",
] as const;
const poiSeeds = concourses.flatMap((concourse, concourseIndex) =>
  poiCategories.map((category, index) => ({
    id: `poi-${concourse.toLowerCase()}-${category}`,
    name: category === "coffee" || category === "restaurant" || category === "retail"
      ? `Sample ${concourse} ${category.replace("_", " ")}`
      : `${concourse} ${category.replace("_", " ")}`,
    category,
    terminal: "Main Terminal",
    concourse,
    x: 20 + concourseIndex * 11 + (index % 2) * 3,
    y: 59 + (concourseIndex % 2) * 20 + Math.floor(index / 2) * 2,
    beforeSecurity: false,
    mobile: category === "coffee" || category === "restaurant",
  })),
) satisfies Parameters<typeof poisFromSeed>[1];

const airportNodes: MapNode[] = [
  node(code, "link-light-rail", "transit_station", "Link Light Rail Station", { x: 5, y: 15, zoneId: "transit" }),
  node(code, "garage-walkway", "parking", "Terminal Parking Garage Walkway", { x: 16, y: 25, zoneId: "parking" }),
  node(code, "departures-curb", "curb_door", "Departures Curb", { x: 28, y: 18, zoneId: "curb" }),
  node(code, "arrivals-curb", "curb_door", "Arrivals Curb", { x: 28, y: 28, zoneId: "curb" }),
  node(code, "rideshare-pickup", "entrance", "Rideshare Pickup", { x: 12, y: 35, zoneId: "rideshare" }),
  node(code, "main-terminal", "concourse_connector", "Main Terminal", { x: 45, y: 40, zoneId: "terminal" }),
  ...["checkpoint-1", "checkpoint-2", "checkpoint-3", "checkpoint-4"].map((id, index) =>
    node(code, id, "checkpoint", `Security Checkpoint ${index + 1}`, { x: 36 + index * 8, y: 43, zoneId: "security" }),
  ),
  ...concourses.map((concourse, index) =>
    node(code, `concourse-${concourse.toLowerCase()}`, "concourse_connector", `Concourse ${concourse}`, {
      terminal: "Main Terminal", concourse, x: 21 + index * 12, y: 53 + (index % 2) * 20, zoneId: `${concourse.toLowerCase()}-connector`,
    }),
  ),
  ...gates,
  ...poiNodesFromSeed(code, poiSeeds),
];

const edges: MapEdge[] = [
  edge(code, "link-light-rail", "garage-walkway", 220),
  edge(code, "garage-walkway", "departures-curb", 140),
  edge(code, "arrivals-curb", "garage-walkway", 140),
  edge(code, "rideshare-pickup", "arrivals-curb", 90),
  edge(code, "departures-curb", "checkpoint-1", 110),
  edge(code, "garage-walkway", "checkpoint-2", 180),
  edge(code, "arrivals-curb", "checkpoint-3", 150),
  edge(code, "rideshare-pickup", "checkpoint-4", 180),
  ...["checkpoint-1", "checkpoint-2", "checkpoint-3", "checkpoint-4"].map((id) =>
    edge(code, id, "main-terminal", 70, { securityBoundary: true }),
  ),
  // Redundant landside paths so closed-corridor rerouting has an alternate.
  edge(code, "link-light-rail", "rideshare-pickup", 160),
  edge(code, "departures-curb", "checkpoint-2", 130),
  edge(code, "garage-walkway", "checkpoint-1", 160),
  edge(code, "main-terminal", "concourse-b", 100),
  edge(code, "concourse-a", "concourse-b", 80),
  edge(code, "concourse-b", "concourse-c", 80),
  ...concourses.flatMap((concourse, index) => [
    edge(code, "main-terminal", `concourse-${concourse.toLowerCase()}`, 110 + index * 10),
    edge(code, `concourse-${concourse.toLowerCase()}`, gateGroups[index][0].id, 50),
    ...linkGates(code, gateGroups[index]),
  ]),
  ...poiSeeds.map((poi, index) => edge(code, poi.id, gates[index % gates.length].id, 18)),
];

const rules: AirportRules = {
  code, name: "Seattle–Tacoma International Airport", city: "Seattle",
  terminals: ["Main Terminal"], concourses: [...concourses], transitName: "Link light rail",
  arrivalAnchors: [
    { arrivalMode: "public_transit", preferredNodeId: "SEA-link-light-rail", notes: "Take Link through the garage walkway to the recommended checkpoint." },
    { arrivalMode: "parking", preferredNodeId: "SEA-garage-walkway", notes: "Use the terminal garage walkway." },
    { arrivalMode: "dropoff", preferredNodeId: "SEA-departures-curb", notes: "Departures curb entrance." },
    { arrivalMode: "rideshare", preferredNodeId: "SEA-rideshare-pickup", notes: "Follow rideshare signage to the terminal." },
    { arrivalMode: "already_inside", preferredNodeId: "SEA-main-terminal", notes: "Starting from the main terminal." },
  ],
};

const now = new Date().toISOString();
export const seaAirport = {
  rules,
  nodes: airportNodes,
  edges,
  pois: poisFromSeed(code, poiSeeds),
  securityCheckpoints: ["1", "2", "3", "4"].map((suffix, index): SecurityWait => ({
    airport: code, checkpointId: `SEA-checkpoint-${suffix}`, checkpointName: `Security Checkpoint ${suffix}`,
    standardWaitMinutes: 9 + index * 4, precheckWaitMinutes: 3 + index, clearWaitMinutes: 2 + index,
    openStatus: "open", lastUpdated: now, sourceType: "demo", confidence: 0.9,
    supportsPrecheck: true, supportsClear: index % 2 === 0, accessible: true,
  })),
};
