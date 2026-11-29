"use client";

// The flat footprint drawing. CityMap falls back to it when WebGL is not available.

import { useEffect, useMemo, useState } from "react";
import type { CaseStatus, CaseSummary } from "@contracts/types";
import { STATUS_LABEL } from "@/components/StatusTag";

type Ring = [number, number][];
interface Building { id: number; ring: Ring }

const WEST = -1.2362;
const NORTH = 51.7486;
const M_PER_DEG_LAT = 110540;
const M_PER_DEG_LNG = 111320 * Math.cos((51.7469 * Math.PI) / 180);
const project = ([lng, lat]: [number, number]): [number, number] => [
  (lng - WEST) * M_PER_DEG_LNG,
  (NORTH - lat) * M_PER_DEG_LAT,
];

function contains(ring: Ring, [x, y]: [number, number]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const centre = (ring: Ring): [number, number] => [
  ring.reduce((s, p) => s + p[0], 0) / ring.length,
  ring.reduce((s, p) => s + p[1], 0) / ring.length,
];
const d = (ring: Ring) => "M" + ring.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";

function paint(status: CaseStatus) {
  const color =
    status === "New"
      ? "var(--signal-red)"
      : status === "Assessing" || status === "Awaiting response"
        ? "var(--signal-amber)"
        : "var(--signal-green)";
  return {
    fill: color,
    stroke: color,
    fillOpacity: status === "Needs review" ? 0 : 1,
    style: { transition: "fill 600ms var(--ease), stroke 600ms var(--ease), fill-opacity 600ms var(--ease)" },
  };
}

export function FlatMap({
  cases,
  selectedId,
  onSelect,
  inset = {},
}: {
  cases: CaseSummary[];
  selectedId: string;
  onSelect: (id: string) => void;
  inset?: { left?: number; right?: number; top?: number; bottom?: number }; // px other panels cover
}) {
  const [buildings, setBuildings] = useState<Building[]>([]);

  useEffect(() => {
    fetch("/data/cowley-buildings.geojson")
      .then((r) => r.json())
      .then((fc: { features: { id: number; geometry: { coordinates: [number, number][][] } }[] }) =>
        setBuildings(fc.features.map((f) => ({ id: f.id, ring: f.geometry.coordinates[0].map(project) }))),
      )
      .catch(() => setBuildings([]));
  }, []);

  const all = useMemo(() => buildings.map((b) => d(b.ring)).join(""), [buildings]);

  const lit = useMemo(
    () =>
      cases.flatMap((c) => {
        if (!c.site || buildings.length === 0) return [];
        const p = project([c.site.lng, c.site.lat]);
        const dist = (b: Building) => Math.hypot(centre(b.ring)[0] - p[0], centre(b.ring)[1] - p[1]);
        const b = buildings.find((x) => contains(x.ring, p)) ?? buildings.reduce((a, x) => (dist(x) < dist(a) ? x : a));
        return [{ c, b, at: centre(b.ring) }];
      }),
    [cases, buildings],
  );

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      {/* The whole Cowley Road box, fitted into the part of the screen nothing floats over. */}
      <svg
        viewBox="0 0 455 376"
        preserveAspectRatio="xMidYMid meet"
        className="absolute"
        style={{ left: inset.left ?? 0, top: inset.top ?? 0, width: `calc(100% - ${(inset.left ?? 0) + (inset.right ?? 0)}px)`, height: `calc(100% - ${(inset.top ?? 0) + (inset.bottom ?? 0)}px)` }}
      >
        <path d={all} fill="var(--ink-raise)" stroke="var(--hairline)" strokeWidth={0.3} />
        {lit.map(({ c, b, at }) => {
          const look = paint(c.status);
          const label = STATUS_LABEL[c.status];
          return (
            <g key={c.id} onClick={() => onSelect(c.id)} className="cursor-pointer">
              <path d={d(b.ring)} {...look} strokeWidth={c.id === selectedId ? 1.2 : 0.8} />
              <g transform={`translate(${(at[0] + 7).toFixed(1)} ${(at[1] - 10).toFixed(1)}) scale(1.8)`}>
                <rect width={Math.max(c.site!.tag.length, label.length + 2) * 2.1 + 5} height={12} fill="var(--ink)" stroke="var(--hairline)" strokeWidth={0.3} />
                <text x={2.5} y={5} fontSize={3.8} fill="var(--paper)">{c.site!.tag}</text>
                <circle cx={3.6} cy={8.4} r={1.1} {...look} strokeWidth={0.4} />
                <text x={6.4} y={9.7} fontSize={3.6} fill="var(--muted)">{label}</text>
              </g>
            </g>
          );
        })}
      </svg>
      <p className="absolute text-xs text-muted" style={{ left: (inset.left ?? 0) + 16, bottom: (inset.bottom ?? 0) + 8 }}>© OpenStreetMap contributors</p>
    </div>
  );
}
