// The committed OpenStreetMap footprints for the Cowley Road box, with a block height for the 3D model.
// FAKE: heights are illustrative (from footprint size), not surveyed. The outlines are real.
import type { CaseSummary } from "@contracts/types";
import { STATUS_LABEL } from "@/components/StatusTag";

export type LngLat = [number, number];
export interface Building { id: number; ring: LngLat[]; at: LngLat; h: number }

export const BOUNDS: [LngLat, LngLat] = [[-1.2362, 51.7452], [-1.2296, 51.7486]];
const LAT0 = 51.7469;
const M_LAT = 110540;
const M_LNG = 111320 * Math.cos((LAT0 * Math.PI) / 180);
const metres = ([lng, lat]: LngLat): LngLat => [lng * M_LNG, lat * M_LAT];

function area(ring: LngLat[]) {
  const m = ring.map(metres);
  let a = 0;
  for (let i = 0, j = m.length - 1; i < m.length; j = i++) a += (m[j][0] + m[i][0]) * (m[j][1] - m[i][1]);
  return Math.abs(a / 2);
}
function contains(ring: LngLat[], [x, y]: LngLat) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export async function loadBuildings(): Promise<Building[]> {
  const fc = (await (await fetch("/data/cowley-buildings.geojson")).json()) as {
    features: { id: number; geometry: { coordinates: LngLat[][] } }[];
  };
  return fc.features.map((f) => {
    const ring = f.geometry.coordinates[0];
    const at: LngLat = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
    const h = Math.min(22, 4.5 + Math.sqrt(area(ring)) * 0.55 + (f.id % 7) * 0.35);
    return { id: f.id, ring, at, h: Math.round(h * 10) / 10 };
  });
}

// The building a case sits on: the footprint containing its point, else the nearest one.
export function snap(buildings: Building[], site: { lng: number; lat: number }): Building {
  const p: LngLat = [site.lng, site.lat];
  const [px, py] = metres(p);
  const dist = (b: Building) => Math.hypot(metres(b.at)[0] - px, metres(b.at)[1] - py);
  return buildings.find((b) => contains(b.ring, p)) ?? buildings.reduce((a, b) => (dist(b) < dist(a) ? b : a));
}

// A small square, in degrees, used for the light column above a case building.
export function square([lng, lat]: LngLat, sideM: number): LngLat[] {
  const dx = sideM / 2 / M_LNG;
  const dy = sideM / 2 / M_LAT;
  return [[lng - dx, lat - dy], [lng + dx, lat - dy], [lng + dx, lat + dy], [lng - dx, lat + dy], [lng - dx, lat - dy]];
}

// The words on a case's map tag. A case flagged by a payroll forecast is not a missed payment, so
// while nobody has picked it up it says what the signal was (the console list uses the same wording).
export const tagLabel = (c: Pick<CaseSummary, "status" | "signal">) =>
  c.status === "New" && c.signal.type === "payroll_shortfall_forecast" ? "Payroll shortfall forecast" : STATUS_LABEL[c.status];
