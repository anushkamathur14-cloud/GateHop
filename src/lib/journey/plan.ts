import type {
  ArrivalMode,
  AirportCode,
  NormalizedFlight,
  SecurityPreference,
  SecurityWait,
} from "@/domain/schemas";
import { demoRepo } from "@/data/repo";
import {
  compareCheckpoints,
  findRoute,
  type RouteResult,
} from "@/lib/routing/engine";
import { getSecurityWaitProvider } from "@/providers/security";
import { differenceInMinutes, subMinutes } from "date-fns";

export type JourneyPlan = {
  flight: NormalizedFlight | null;
  airportCode: AirportCode;
  arrivalMode: ArrivalMode;
  securityPreference: SecurityPreference;
  startNodeId: string;
  startLabel: string;
  gateNodeId: string | null;
  checkpointId: string | null;
  checkpointName: string | null;
  checkpointReason: string | null;
  route: RouteResult | null;
  walkToCheckpointMinutes: number;
  checkpointWaitMinutes: number;
  walkToGateMinutes: number;
  totalJourneyMinutes: number;
  recommendedAirportArrival: string | null;
  boardingCountdownMinutes: number | null;
  slackMinutes: number | null;
  messaging: string[];
  timeline: { id: string; label: string; minutes: number; warning?: boolean }[];
  alerts: { severity: "info" | "warning" | "critical"; text: string }[];
};

function waitForPreference(wait: SecurityWait, pref: SecurityPreference): number {
  if (pref === "precheck" && wait.supportsPrecheck) return wait.precheckWaitMinutes;
  if (pref === "clear" && wait.supportsClear) return wait.clearWaitMinutes;
  return wait.standardWaitMinutes;
}

export async function planJourney(input: {
  airportCode: AirportCode;
  flight: NormalizedFlight | null;
  arrivalMode: ArrivalMode;
  securityPreference: SecurityPreference;
  manualGate?: string;
}): Promise<JourneyPlan> {
  const airport = demoRepo.getAirport(input.airportCode);
  const nodes = demoRepo.getNodes(input.airportCode);
  const edges = demoRepo.getEdges(input.airportCode);
  const waits = await getSecurityWaitProvider().getWaits(input.airportCode);

  const anchor =
    airport.rules.arrivalAnchors.find((a) => a.arrivalMode === input.arrivalMode) ??
    airport.rules.arrivalAnchors[0];

  let startNodeId = anchor?.preferredNodeId ?? nodes.find((n) => n.type === "entrance")?.id ?? nodes[0]?.id;
  if (input.arrivalMode === "already_inside") {
    startNodeId =
      nodes.find((n) => n.type === "concourse_connector")?.id ?? startNodeId;
  }

  const gateLabel =
    input.manualGate ||
    input.flight?.gate ||
    nodes.find((n) => n.type === "gate")?.label.replace("Gate ", "") ||
    null;

  const gateNode =
    nodes.find(
      (n) =>
        n.type === "gate" &&
        (n.label === `Gate ${gateLabel}` ||
          n.label.replace("Gate ", "") === gateLabel ||
          n.id.endsWith(`gate-${gateLabel}`)),
    ) ?? nodes.find((n) => n.type === "gate");

  const accessibleOnly = input.securityPreference === "accessible";

  const checkpointComparison = compareCheckpoints({
    nodes,
    edges,
    startId: startNodeId,
    gateId: gateNode?.id ?? startNodeId,
    checkpoints: waits.map((w) => ({
      id: w.checkpointId,
      waitSeconds: waitForPreference(w, input.securityPreference) * 60,
      open: w.openStatus !== "closed",
      accessible: w.accessible,
    })),
    accessibleOnly,
  });

  const bestCp = waits.find((w) => w.checkpointId === checkpointComparison.bestId);
  const waitMinutes = bestCp ? waitForPreference(bestCp, input.securityPreference) : 10;

  const route = gateNode
    ? findRoute(nodes, edges, startNodeId, gateNode.id, {
        accessibleOnly,
        checkpointWaitSeconds: bestCp
          ? { [bestCp.checkpointId]: waitMinutes * 60 }
          : {},
      })
    : null;

  const toCp = bestCp
    ? findRoute(nodes, edges, startNodeId, bestCp.checkpointId, { accessibleOnly })
    : null;
  const toGate = bestCp && gateNode
    ? findRoute(nodes, edges, bestCp.checkpointId, gateNode.id, {
        accessibleOnly,
        checkpointWaitSeconds: { [bestCp.checkpointId]: waitMinutes * 60 },
      })
    : null;

  const walkToCheckpointMinutes = (toCp?.totalSeconds ?? 0) / 60;
  const walkToGateMinutes = Math.max(0, ((toGate?.totalSeconds ?? 0) / 60) - waitMinutes);
  const totalJourneyMinutes = walkToCheckpointMinutes + waitMinutes + walkToGateMinutes;

  const departure = input.flight
    ? new Date(input.flight.estimatedDeparture)
    : null;
  const boardingCountdownMinutes = departure
    ? differenceInMinutes(departure, new Date()) - 30
    : null;
  const recommendedAirportArrival = departure
    ? subMinutes(departure, Math.ceil(totalJourneyMinutes + 45)).toISOString()
    : null;
  const slackMinutes =
    boardingCountdownMinutes != null
      ? boardingCountdownMinutes - totalJourneyMinutes
      : null;

  const messaging: string[] = [];
  const alerts: JourneyPlan["alerts"] = [];

  if (input.flight?.previousGate && input.flight.gate) {
    const text = `Your gate changed from ${input.flight.previousGate} to ${input.flight.gate}. We updated your route.`;
    messaging.push(text);
    alerts.push({ severity: "warning", text });
  }

  if (checkpointComparison.rankings.length > 1) {
    const best = checkpointComparison.rankings[0];
    const second = checkpointComparison.rankings[1];
    if (second && second.totalSeconds - best.totalSeconds > 300) {
      const saved = Math.round((second.totalSeconds - best.totalSeconds) / 60);
      messaging.push(
        `This checkpoint is currently slower. ${bestCp?.checkpointName ?? "Another checkpoint"} should save approximately ${saved} minutes.`,
      );
    }
  }

  if (slackMinutes != null) {
    if (slackMinutes < 10) {
      messaging.push("Skip shopping for now. Head directly to your recommended checkpoint.");
      alerts.push({
        severity: "critical",
        text: "Time is tight — go straight to security and your gate.",
      });
    } else if (slackMinutes < 25) {
      messaging.push(
        "You have time for a quick coffee, but stay within five minutes of your route.",
      );
      alerts.push({ severity: "warning", text: "Limited buffer for stops." });
    } else {
      messaging.push("You have time to explore places on your route before boarding.");
    }
  }

  if (anchor?.notes) messaging.push(anchor.notes);
  if (airport.rules.internationalNotes && input.flight?.destination) {
    messaging.push(airport.rules.internationalNotes);
  }

  const startLabel = nodes.find((n) => n.id === startNodeId)?.label ?? "Arrival point";

  const timeline: JourneyPlan["timeline"] = [
    { id: "arrive", label: "Arrive at airport", minutes: 0 },
    {
      id: "walk-cp",
      label: "Walk to terminal or checkpoint",
      minutes: Math.round(walkToCheckpointMinutes),
    },
    {
      id: "security",
      label: "Clear security",
      minutes: Math.round(waitMinutes),
      warning: waitMinutes > 20,
    },
    {
      id: "optional",
      label: "Optional food or retail stop",
      minutes: slackMinutes != null && slackMinutes > 20 ? 10 : 0,
      warning: slackMinutes != null && slackMinutes < 20,
    },
    {
      id: "walk-gate",
      label: "Walk to gate",
      minutes: Math.round(walkToGateMinutes),
    },
    {
      id: "gate",
      label: "Recommended gate arrival",
      minutes: 0,
      warning: slackMinutes != null && slackMinutes < 10,
    },
  ];

  return {
    flight: input.flight,
    airportCode: input.airportCode,
    arrivalMode: input.arrivalMode,
    securityPreference: input.securityPreference,
    startNodeId,
    startLabel,
    gateNodeId: gateNode?.id ?? null,
    checkpointId: bestCp?.checkpointId ?? null,
    checkpointName: bestCp?.checkpointName ?? null,
    checkpointReason: checkpointComparison.rankings[0]?.reason ?? null,
    route,
    walkToCheckpointMinutes,
    checkpointWaitMinutes: waitMinutes,
    walkToGateMinutes,
    totalJourneyMinutes,
    recommendedAirportArrival,
    boardingCountdownMinutes,
    slackMinutes,
    messaging,
    timeline,
    alerts,
  };
}
