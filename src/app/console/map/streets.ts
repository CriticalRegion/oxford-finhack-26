// OpenStreetMap road centre lines for the Cowley Road box, a few public places, and the way along the
// streets from any building to where Cowley Road leaves the model towards the city centre.
// FAKE: "Demo Council" is not a real place. Its marker stands at that edge of the map, meaning "off the
// map, this way"; no real council building is shown.
import type { LngLat } from "./buildings";

const M_LAT = 110540;
const M_LNG = 111320 * Math.cos((51.7469 * Math.PI) / 180);
const metres = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * M_LNG, (a[1] - b[1]) * M_LAT);

export type RoadKind = "main" | "street" | "lane";
interface RoadFeature { type: "Feature"; properties: { kind: RoadKind; name?: string }; geometry: { type: "LineString"; coordinates: LngLat[] } }
export interface Landmark { name: string; at: LngLat }
export interface Streets {
  roads: { type: "FeatureCollection"; features: RoadFeature[] };
  landmarks: Landmark[];
  council: LngLat;
  route(from: LngLat): LngLat[] | null;
}

export async function loadStreets(): Promise<Streets> {
  const fc = (await (await fetch("/data/cowley-streets.geojson")).json()) as {
    features: { properties: { kind: string; name?: string }; geometry: { type: string; coordinates: unknown } }[];
  };
  const roads = fc.features.filter((f) => f.geometry.type === "LineString") as unknown as RoadFeature[];
  const landmarks = fc.features
    .filter((f) => f.properties.kind === "landmark")
    .map((f) => ({ name: f.properties.name ?? "", at: f.geometry.coordinates as LngLat }));

  // The street graph: OSM ways share exact coordinates where they meet.
  const key = (p: LngLat) => `${p[0]},${p[1]}`;
  const at = new Map<string, LngLat>();
  const next = new Map<string, { to: string; d: number }[]>();
  const link = (a: LngLat, b: LngLat) => {
    const [ka, kb] = [key(a), key(b)];
    at.set(ka, a).set(kb, b);
    const d = metres(a, b);
    next.set(ka, [...(next.get(ka) ?? []), { to: kb, d }]);
    next.set(kb, [...(next.get(kb) ?? []), { to: ka, d }]);
  };
  for (const r of roads) for (let i = 1; i < r.geometry.coordinates.length; i++) link(r.geometry.coordinates[i - 1], r.geometry.coordinates[i]);

  // The council end: the westernmost point of Cowley Road in the data.
  let council: LngLat = [-1.23821, 51.748184];
  for (const r of roads) if (r.properties.name === "Cowley Road") for (const p of r.geometry.coordinates) if (p[0] < council[0]) council = p;

  // Shortest way to the council from every junction, worked out once.
  const dist = new Map<string, number>([[key(council), 0]]);
  const toward = new Map<string, string>();
  const open = new Set([key(council)]);
  while (open.size > 0) {
    let k = "";
    let best = Infinity;
    for (const o of open) if (dist.get(o)! < best) { best = dist.get(o)!; k = o; }
    open.delete(k);
    for (const { to, d } of next.get(k) ?? []) {
      if (best + d < (dist.get(to) ?? Infinity)) {
        dist.set(to, best + d);
        toward.set(to, k);
        open.add(to);
      }
    }
  }

  const route = (from: LngLat): LngLat[] | null => {
    let start = "";
    let best = Infinity;
    for (const [k, p] of at) {
      const d = metres(from, p);
      if (d < best && dist.has(k)) { best = d; start = k; }
    }
    if (!start) return null;
    const path: LngLat[] = [from];
    for (let k: string | undefined = start; k; k = toward.get(k)) path.push(at.get(k)!);
    return path;
  };

  return { roads: { type: "FeatureCollection", features: roads }, landmarks, council, route };
}

// The first `k` (0..1) of a path, by length, and the point where it ends.
export function partOf(path: LngLat[], k: number): LngLat[] {
  const lengths = path.slice(1).map((p, i) => metres(path[i], p));
  let left = lengths.reduce((s, d) => s + d, 0) * Math.max(0, Math.min(1, k));
  const out: LngLat[] = [path[0]];
  for (let i = 0; i < lengths.length; i++) {
    if (left >= lengths[i]) {
      out.push(path[i + 1]);
      left -= lengths[i];
    } else {
      const t = lengths[i] === 0 ? 0 : left / lengths[i];
      out.push([path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t]);
      break;
    }
  }
  return out;
}

export const farFromAll = (p: LngLat, others: LngLat[], m: number) => others.every((o) => metres(p, o) >= m);
