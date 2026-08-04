import type { MapEdge, MapNode, SecurityWait } from "@/domain/schemas";
import {
  edge, gateNodes, linkGates, node, poiNodesFromSeed, poisFromSeed, type AirportRules,
} from "./helpers";

const code = "ATL" as const;
const concourses = ["T", "A", "B", "C", "D", "E", "F"] as const;
const gateGroups = concourses.map((concourse, index) =>
  gateNodes(code, concourse, concourse === "F" ? "International Terminal" : "Domestic Terminal", 4, 12 + index * 12, 57 + (index % 2) * 22),
);
const gates = gateGroups.flat();
const poiCategories = [
  "restroom", "accessible_restroom", "coffee", "restaurant", "retail",
  "charging", "water", "nursing", "pet_relief",
] as const;
const poiSeeds = concourses.flatMap((concourse, concourseIndex) =>
  poiCategories.slice(0, concourseIndex < 2 ? 9 : 6).map((category, index) => ({
    id: `poi-${concourse.toLowerCase()}-${category}`,
    name: category === "coffee" || category === "restaurant" || category === "retail"
      ? `Sample ${concourse} ${category.replace("_", " ")}`
      : `${concourse} ${category.replace("_", " ")}`,
    category, terminal: concourse === "F" ? "International Terminal" : "Domestic Terminal", concourse,
    x: 12 + concourseIndex * 12 + (index % 3) * 3, y: 63 + (concourseIndex % 2) * 22 + Math.floor(index / 3) * 2,
    beforeSecurity: false, mobile: category === "coffee" || category === "restaurant",
  })),
) satisfies Parameters<typeof poisFromSeed>[1];

const airportNodes: MapNode[] = [
  node(code, "marta", "transit_station", "MARTA Station (Domestic Terminal)", { terminal: "Domestic Terminal", x: 5, y: 18, zoneId: "marta" }),
  node(code, "domestic-north-curb", "curb_door", "Domestic North Curb", { terminal: "Domestic Terminal", x: 20, y: 25, zoneId: "curb" }),
  node(code, "domestic-south-curb", "curb_door", "Domestic South Curb", { terminal: "Domestic Terminal", x: 20, y: 34, zoneId: "curb" }),
  node(code, "international-curb", "curb_door", "International Terminal Curb", { terminal: "International Terminal", x: 86, y: 27, zoneId: "curb" }),
  node(code, "parking", "parking", "Domestic Daily Parking", { x: 12, y: 28, zoneId: "parking" }),
  node(code, "rideshare", "entrance", "Rideshare Pickup", { x: 10, y: 40, zoneId: "rideshare" }),
  node(code, "domestic-checkin", "concourse_connector", "Domestic Check-in", { terminal: "Domestic Terminal", x: 31, y: 42, zoneId: "domestic-checkin" }),
  node(code, "international-checkin", "concourse_connector", "International Check-in", { terminal: "International Terminal", x: 78, y: 42, zoneId: "international-checkin" }),
  ...["north", "south", "main", "international"].map((name, index) =>
    node(code, `checkpoint-${name}`, "checkpoint", `${name[0].toUpperCase()}${name.slice(1)} Security`, { x: 35 + index * 10, y: 48, zoneId: "security" }),
  ),
  ...concourses.map((concourse, index) =>
    node(code, `plane-train-${concourse.toLowerCase()}`, "airport_train_station", `Plane Train ${concourse} Station`, {
      terminal: concourse === "F" ? "International Terminal" : "Domestic Terminal", concourse, x: 12 + index * 12, y: 52 + (index % 2) * 22, zoneId: "plane-train",
    }),
  ),
  ...gates, ...poiNodesFromSeed(code, poiSeeds),
];

const edges: MapEdge[] = [
  edge(code, "marta", "domestic-north-curb", 120),
  edge(code, "parking", "domestic-south-curb", 90),
  edge(code, "rideshare", "domestic-south-curb", 80),
  edge(code, "domestic-north-curb", "domestic-checkin", 110),
  edge(code, "domestic-south-curb", "domestic-checkin", 100),
  edge(code, "international-curb", "international-checkin", 120),
  edge(code, "domestic-checkin", "checkpoint-north", 60),
  edge(code, "domestic-checkin", "checkpoint-south", 60),
  edge(code, "domestic-checkin", "checkpoint-main", 65),
  edge(code, "international-checkin", "checkpoint-international", 60),
  ...["north", "south", "main", "international"].map((name, index) =>
    edge(code, `checkpoint-${name}`, `plane-train-${concourses[index + 1]?.toLowerCase() ?? "t"}`, 80, { securityBoundary: true }),
  ),
  ...concourses.flatMap((concourse, index) => [
    ...(index ? [edge(code, `plane-train-${concourses[index - 1].toLowerCase()}`, `plane-train-${concourse.toLowerCase()}`, 500, { requiresTrain: true, trainFrequencySeconds: 120 })] : []),
    edge(code, `plane-train-${concourse.toLowerCase()}`, gateGroups[index][0].id, 55),
    ...linkGates(code, gateGroups[index]),
  ]),
  ...poiSeeds.map((poi, index) => edge(code, poi.id, gates[index % gates.length].id, 18)),
];

const rules: AirportRules = {
  code, name: "Hartsfield-Jackson Atlanta International Airport", city: "Atlanta",
  terminals: ["Domestic Terminal", "International Terminal"], concourses: [...concourses], transitName: "MARTA and Plane Train",
  internationalNotes: "International travelers should use Domestic check-in only when their airline directs it; otherwise proceed directly to the International Terminal curb and check-in.",
  arrivalAnchors: [
    { arrivalMode: "public_transit", preferredNodeId: "ATL-marta", notes: "MARTA is inside the Domestic Terminal." },
    { arrivalMode: "parking", preferredNodeId: "ATL-parking", notes: "Domestic parking connects to the South curb." },
    { arrivalMode: "dropoff", preferredNodeId: "ATL-domestic-north-curb", notes: "Use Domestic North or South for domestic check-in." },
    { arrivalMode: "dropoff", preferredNodeId: "ATL-international-curb", notes: "International departures should go to the International Terminal." },
    { arrivalMode: "rideshare", preferredNodeId: "ATL-rideshare", notes: "Rideshare pickup connects through Domestic South." },
    { arrivalMode: "already_inside", preferredNodeId: "ATL-plane-train-t", notes: "Starting inside near Concourse T / Plane Train." },
  ],
};

const now = new Date().toISOString();
export const atlAirport = {
  rules, nodes: airportNodes, edges, pois: poisFromSeed(code, poiSeeds),
  securityCheckpoints: ["North", "South", "Main", "International"].map((name, index): SecurityWait => ({
    airport: code, checkpointId: `ATL-checkpoint-${name.toLowerCase()}`, checkpointName: `${name} Security`,
    standardWaitMinutes: 8 + index * 5, precheckWaitMinutes: 3 + index, clearWaitMinutes: 2 + index,
    openStatus: "open", lastUpdated: now, sourceType: "demo", confidence: 0.92,
    supportsPrecheck: true, supportsClear: index !== 3, accessible: true,
  })),
};
