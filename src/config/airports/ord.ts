import type { MapEdge, MapNode, SecurityWait } from "@/domain/schemas";
import {
  edge, gateNodes, linkGates, node, poiNodesFromSeed, poisFromSeed, type AirportRules,
} from "./helpers";

const code = "ORD" as const;
const terminals = ["T1", "T2", "T3", "T5"] as const;
const gateGroups = terminals.map((terminal, index) =>
  gateNodes(code, terminal, terminal, 6, 18 + index * 19, 58 + (index % 2) * 18),
);
const gates = gateGroups.flat();
const poiCategories = [
  "restroom", "accessible_restroom", "coffee", "restaurant", "retail",
  "charging", "water", "nursing", "pet_relief",
] as const;
const poiSeeds = terminals.flatMap((terminal, terminalIndex) =>
  poiCategories.map((category, index) => ({
    id: `poi-${terminal.toLowerCase()}-${category}`,
    name: category === "coffee" || category === "restaurant" || category === "retail"
      ? `Sample ${terminal} ${category.replace("_", " ")}`
      : `${terminal} ${category.replace("_", " ")}`,
    category, terminal, concourse: terminal,
    x: 18 + terminalIndex * 19 + (index % 3) * 3, y: 64 + (terminalIndex % 2) * 18 + Math.floor(index / 3) * 2,
    beforeSecurity: false, mobile: category === "coffee" || category === "restaurant",
  })),
) satisfies Parameters<typeof poisFromSeed>[1];

const airportNodes: MapNode[] = [
  node(code, "cta-blue-line", "transit_station", "CTA Blue Line (Lower Level, Terminal 2)", { terminal: "T2", floor: 0, x: 5, y: 18, zoneId: "cta" }),
  node(code, "ats-t2", "airport_train_station", "ATS Terminal 2", { terminal: "T2", x: 16, y: 25, zoneId: "ats" }),
  node(code, "ats-t5", "airport_train_station", "ATS Terminal 5", { terminal: "T5", x: 83, y: 25, zoneId: "ats" }),
  node(code, "parking", "parking", "Main Parking Garage", { x: 24, y: 18, zoneId: "parking" }),
  node(code, "rideshare", "entrance", "Rideshare Pickup", { x: 11, y: 35, zoneId: "rideshare" }),
  ...terminals.flatMap((terminal, index) => [
    node(code, `${terminal.toLowerCase()}-departures-curb`, "curb_door", `${terminal} Departures Curb`, { terminal, x: 24 + index * 20, y: 35, zoneId: "curb" }),
    node(code, `${terminal.toLowerCase()}-arrivals-curb`, "curb_door", `${terminal} Arrivals Curb`, { terminal, x: 24 + index * 20, y: 42, zoneId: "curb" }),
    node(code, `${terminal.toLowerCase()}-connector`, "concourse_connector", `${terminal} Concourse Connector`, { terminal, concourse: terminal, x: 18 + index * 19, y: 56 + (index % 2) * 18, zoneId: `${terminal.toLowerCase()}-connector` }),
    node(code, `checkpoint-${terminal.toLowerCase()}`, "checkpoint", `${terminal} Security Checkpoint`, { terminal, x: 25 + index * 19, y: 49, zoneId: "security" }),
  ]),
  ...gates, ...poiNodesFromSeed(code, poiSeeds),
];

const edges: MapEdge[] = [
  edge(code, "cta-blue-line", "ats-t2", 90),
  edge(code, "ats-t2", "ats-t5", 950, { requiresTrain: true, trainFrequencySeconds: 240 }),
  edge(code, "parking", "t2-departures-curb", 160),
  edge(code, "rideshare", "t2-arrivals-curb", 120),
  edge(code, "t1-departures-curb", "t2-departures-curb", 260),
  edge(code, "t2-departures-curb", "t3-departures-curb", 300),
  edge(code, "t3-departures-curb", "t5-departures-curb", 520),
  ...terminals.flatMap((terminal, index) => [
    edge(code, `${terminal.toLowerCase()}-arrivals-curb`, `${terminal.toLowerCase()}-departures-curb`, 70),
    edge(code, `${terminal.toLowerCase()}-departures-curb`, `checkpoint-${terminal.toLowerCase()}`, 100),
    edge(code, `checkpoint-${terminal.toLowerCase()}`, `${terminal.toLowerCase()}-connector`, 65, { securityBoundary: true }),
    edge(code, `${terminal.toLowerCase()}-connector`, gateGroups[index][0].id, 45),
    ...linkGates(code, gateGroups[index]),
  ]),
  edge(code, "ats-t2", "t2-departures-curb", 100),
  edge(code, "ats-t5", "t5-departures-curb", 100),
  ...poiSeeds.map((poi, index) => edge(code, poi.id, gates[index % gates.length].id, 18)),
];

const rules: AirportRules = {
  code, name: "O'Hare International Airport", city: "Chicago", terminals: [...terminals],
  concourses: [...terminals], transitName: "CTA Blue Line and Airport Transit System",
  arrivalAnchors: [
    { arrivalMode: "public_transit", preferredNodeId: "ORD-cta-blue-line", notes: "CTA Blue Line arrives on the lower level near Terminal 2.", trainStationNodeId: "ORD-ats-t2" },
    { arrivalMode: "public_transit", preferredNodeId: "ORD-ats-t5", notes: "For Terminal 5, transfer from CTA to ATS.", requiresTrainTransfer: true, trainStationNodeId: "ORD-ats-t5" },
    { arrivalMode: "parking", preferredNodeId: "ORD-parking", notes: "Walk from the main garage to your terminal curb." },
    { arrivalMode: "dropoff", preferredNodeId: "ORD-t2-departures-curb", notes: "Use the departures curb matching your terminal." },
    { arrivalMode: "rideshare", preferredNodeId: "ORD-rideshare", notes: "Rideshare pickup connects to Terminal 2 arrivals." },
    { arrivalMode: "already_inside", preferredNodeId: "ORD-ats-t2", notes: "Starting inside near Terminal 2." },
  ],
};

const now = new Date().toISOString();
export const ordAirport = {
  rules, nodes: airportNodes, edges, pois: poisFromSeed(code, poiSeeds),
  securityCheckpoints: terminals.map((terminal, index): SecurityWait => ({
    airport: code, checkpointId: `ORD-checkpoint-${terminal.toLowerCase()}`, checkpointName: `${terminal} Security Checkpoint`,
    standardWaitMinutes: 12 + index * 3, precheckWaitMinutes: 4 + index, clearWaitMinutes: 3,
    openStatus: "open", lastUpdated: now, sourceType: "demo", confidence: 0.9,
    supportsPrecheck: true, supportsClear: terminal !== "T5", accessible: true,
  })),
};
