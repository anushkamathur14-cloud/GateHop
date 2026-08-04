"use client";

import { useMemo, useState } from "react";
import type { CommunityReport, MapEdge, MapNode, PointOfInterest } from "@/domain/schemas";
import { cn } from "@/lib/utils";
import { brand } from "@/config/brand";

export type MapRendererProps = {
  nodes: MapNode[];
  edges: MapEdge[];
  pois: PointOfInterest[];
  reports?: CommunityReport[];
  routePath?: string[];
  startId?: string | null;
  endId?: string | null;
  sponsoredPoiIds?: string[];
  floor?: number;
  onSelectPoi?: (poi: PointOfInterest) => void;
  onSelectNode?: (node: MapNode) => void;
  className?: string;
};

const categoryColor: Record<string, string> = {
  gate: "#0f4c81",
  checkpoint: "#b45309",
  transit_station: "#0f766e",
  curb_door: "#334155",
  parking: "#475569",
  restaurant: "#be123c",
  shop: "#7c3aed",
  restroom: "#0369a1",
  lounge: "#a16207",
  amenity: "#64748b",
  airport_train_station: "#0f766e",
  concourse_connector: "#1e293b",
  entrance: "#334155",
  elevator: "#57534e",
  escalator: "#57534e",
  stairs: "#57534e",
};

export function AirportMap({
  nodes,
  edges,
  pois,
  reports = [],
  routePath = [],
  startId,
  endId,
  sponsoredPoiIds = [],
  floor,
  onSelectPoi,
  onSelectNode,
  className,
}: MapRendererProps) {
  const [hover, setHover] = useState<string | null>(null);

  const visibleNodes = useMemo(
    () => (floor == null ? nodes : nodes.filter((n) => n.floor === floor || n.type === "elevator")),
    [nodes, floor],
  );
  const nodeMap = useMemo(() => new Map(visibleNodes.map((n) => [n.id, n])), [visibleNodes]);
  const routeSet = useMemo(() => new Set(routePath), [routePath]);

  const routeLines = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let i = 0; i < routePath.length - 1; i++) {
      const a = nodeMap.get(routePath[i]) ?? nodes.find((n) => n.id === routePath[i]);
      const b = nodeMap.get(routePath[i + 1]) ?? nodes.find((n) => n.id === routePath[i + 1]);
      if (a && b) lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }
    return lines;
  }, [routePath, nodeMap, nodes]);

  const corridorLines = useMemo(() => {
    return edges
      .filter((e) => !e.temporarilyClosed)
      .map((e) => {
        const a = nodes.find((n) => n.id === e.fromNodeId);
        const b = nodes.find((n) => n.id === e.toNodeId);
        if (!a || !b) return null;
        if (floor != null && a.floor !== floor && b.floor !== floor) return null;
        return { id: e.id, x1: a.x, y1: a.y, x2: b.x, y2: b.y, closed: e.temporarilyClosed };
      })
      .filter(Boolean) as { id: string; x1: number; y1: number; x2: number; y2: number }[];
  }, [edges, nodes, floor]);

  return (
    <div className={cn("relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#e8eef5]", className)}>
      <svg
        viewBox="0 0 100 100"
        role="img"
        aria-label="Schematic airport map"
        className="h-[min(70vh,520px)] w-full"
      >
        <defs>
          <linearGradient id="terminalFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#dbe7f3" />
            <stop offset="100%" stopColor="#c5d6e8" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="100" height="100" fill="url(#terminalFill)" />
        <rect x="8" y="12" width="84" height="76" rx="3" fill="#f7fafc" stroke="#94a3b8" strokeWidth="0.4" opacity="0.9" />

        {corridorLines.map((l) => (
          <line
            key={l.id}
            x1={l.x1}
            y1={l.y1}
            x2={l.x2}
            y2={l.y2}
            stroke="#cbd5e1"
            strokeWidth="0.35"
          />
        ))}

        {routeLines.map((l, i) => (
          <line
            key={`route-${i}`}
            x1={l.x1}
            y1={l.y1}
            x2={l.x2}
            y2={l.y2}
            stroke="#0f4c81"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.95"
          />
        ))}

        {visibleNodes.map((n) => {
          const isRoute = routeSet.has(n.id);
          const isStart = n.id === startId;
          const isEnd = n.id === endId;
          const r = n.type === "gate" ? 0.9 : n.type === "checkpoint" ? 1.1 : 0.8;
          return (
            <g key={n.id}>
              <circle
                cx={n.x}
                cy={n.y}
                r={isStart || isEnd ? r + 0.5 : r}
                fill={categoryColor[n.type] ?? "#64748b"}
                stroke={isRoute ? "#0f4c81" : "#fff"}
                strokeWidth={isRoute ? 0.35 : 0.2}
                className="cursor-pointer"
                tabIndex={0}
                role="button"
                aria-label={n.label}
                onClick={() => onSelectNode?.(n)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") onSelectNode?.(n);
                }}
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover(null)}
              />
              {(n.type === "gate" || isStart || isEnd || hover === n.id) && (
                <text
                  x={n.x}
                  y={n.y - 1.6}
                  textAnchor="middle"
                  fontSize="1.8"
                  fill="#0f172a"
                  className="pointer-events-none select-none"
                >
                  {isStart ? "Start" : isEnd ? "Gate" : n.label.replace("Gate ", "")}
                </text>
              )}
            </g>
          );
        })}

        {pois
          .filter((p) => floor == null || p.floor === floor)
          .map((p) => {
            const sponsored = sponsoredPoiIds.includes(p.id);
            return (
              <g
                key={p.id}
                className="cursor-pointer"
                onClick={() => onSelectPoi?.(p)}
                role="button"
                tabIndex={0}
                aria-label={`${p.name}${sponsored ? `, ${brand.copy.sponsoredBadge}` : ""}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") onSelectPoi?.(p);
                }}
              >
                <rect
                  x={p.x - 0.7}
                  y={p.y - 0.7}
                  width="1.4"
                  height="1.4"
                  rx="0.2"
                  fill={sponsored ? "#7c3aed" : categoryColor[p.category] ?? "#64748b"}
                  opacity="0.9"
                />
                {sponsored && (
                  <text x={p.x} y={p.y + 2.2} textAnchor="middle" fontSize="1.4" fill="#5b21b6">
                    Sponsored
                  </text>
                )}
              </g>
            );
          })}

        {reports
          .filter((r) => r.status !== "rejected" && r.status !== "resolved" && r.status !== "expired")
          .map((r) => {
            const node = nodes.find((n) => n.id === r.nodeId) ?? pois.find((p) => p.id === r.poiId);
            if (!node) return null;
            return (
              <circle
                key={r.id}
                cx={node.x}
                cy={node.y}
                r="1.2"
                fill="none"
                stroke="#ea580c"
                strokeWidth="0.35"
                strokeDasharray="0.5 0.4"
              >
                <title>{`Community report: ${r.category}`}</title>
              </circle>
            );
          })}
      </svg>
    </div>
  );
}
