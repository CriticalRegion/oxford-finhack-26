"use client";

// The street as a 3D block model: the OpenStreetMap footprints extruded, each case building lit by the
// status the store returned. Apart from a slow camera drift, nothing here moves on its own account:
// every colour change, ring and camera flight follows a stored status (MASTER_PROMPT s10, layer 3).
import { useEffect, useRef } from "react";
import type { GeoJSONSource, Map as MlMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { CaseStatus, CaseSummary } from "@contracts/types";
import { STATUS_LABEL } from "@/components/StatusTag";
import { BOUNDS, loadBuildings, snap, square, tagLabel, type Building, type LngLat } from "./buildings";
import { farFromAll, loadStreets, partOf } from "./streets";
import "./city.css";

type RGB = [number, number, number];
type Look = "red" | "amber" | "outline" | "green";
const lookOf = (s: CaseStatus): Look =>
  s === "New" ? "red" : s === "Assessing" || s === "Awaiting response" ? "amber" : s === "Needs review" ? "outline" : "green";

// The map key: one entry per look, named with the same status words the tags use.
const LEGEND: [Look, CaseStatus][] = [["red", "New"], ["amber", "Assessing"], ["outline", "Needs review"], ["green", "Action recorded"]];

// How much of the map other panels cover, in px. By default the agent panel floats over the right (ConsoleApp).
export interface Inset { left?: number; right?: number; top?: number; bottom?: number }
const DEFAULT_INSET: Inset = { right: 560 };
const BEARING = -24;
const COLUMN: Record<Look, number> = { red: 46, amber: 58, outline: 24, green: 16 }; // metres of light above the roof
const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

const hex = (v: string): RGB => {
  const n = parseInt(v.trim().slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB) => `rgb(${c.map(Math.round).join(",")})`;
const rgb = (c: RGB) => ["rgb", ...c.map(Math.round)]; // a colour inside a style expression
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const expr = (e: unknown) => e as never; // style expressions, checked by the map at runtime

interface Lit {
  building: Building;
  columnId: number;
  look: Look;
  body: RGB;   // the building's colour now
  glow: RGB;   // the light's colour now (edge and column)
  column: number;
  tween: { body: [RGB, RGB]; glow: [RGB, RGB]; t0: number; ms: number } | null;
  route: LngLat[] | null; // along the streets from this building to the council end of the map
  drawn: number;          // 0..1 of the route on screen
  sentAt: number;         // when the referral left, for the one pulse along the route
  tag: HTMLElement;
  ring: HTMLElement;
  markers: Marker[];
}

export function CityMap({
  cases,
  selectedId,
  onSelect,
  onFail,
  inset = DEFAULT_INSET,
}: {
  cases: CaseSummary[];
  selectedId: string;
  onSelect: (id: string) => void;
  onFail: () => void;
  inset?: Inset;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<SVGSVGElement>(null);
  const insetRef = useRef(inset);
  const apiRef = useRef<{ sync(list: CaseSummary[]): void; select(id: string): void } | null>(null);
  const casesRef = useRef(cases);
  const selectedRef = useRef(selectedId);
  const handlers = useRef({ onSelect, onFail });

  useEffect(() => {
    handlers.current = { onSelect, onFail };
    insetRef.current = inset;
  }, [onSelect, onFail, inset]);
  useEffect(() => {
    casesRef.current = cases;
    apiRef.current?.sync(cases);
  }, [cases]);
  useEffect(() => {
    if (selectedRef.current === selectedId) return;
    selectedRef.current = selectedId;
    apiRef.current?.select(selectedId);
  }, [selectedId]);

  useEffect(() => {
    const box = boxRef.current!;
    let map: MlMap | null = null;
    let raf = 0;
    let dead = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const touched = () => {
      lastUser = performance.now();
      at = null; // the operator has taken the camera: stop circling
    };
    let lastUser = -1e9;
    let at: string | null = null; // the case whose building the camera last flew to
    box.addEventListener("pointerdown", touched);
    box.addEventListener("wheel", touched, { passive: true });

    (async () => {
      const [{ default: maplibregl }, buildings, streets] = await Promise.all([import("maplibre-gl"), loadBuildings(), loadStreets()]);
      if (dead) return;
      const style = getComputedStyle(box);
      const tone = (name: string) => hex(style.getPropertyValue(name));
      const ink = tone("--ink");
      const raise = tone("--ink-raise");
      const paper = tone("--paper");
      const green = tone("--signal-green");
      // Needs review keeps the design's "green outline": the body stays dark, the edge and light are green.
      const bodyOf: Record<Look, RGB> = { red: tone("--signal-red"), amber: tone("--signal-amber"), outline: mix(raise, green, 0.42), green };
      const glowOf: Record<Look, RGB> = { ...bodyOf, outline: green };
      // The brand accent is the agent's colour: its planned way from a case to the council.
      const accent = hex(style.getPropertyValue("--accent").trim() || "#7ab8ff");
      const tint = (c: RGB, a: number) => `rgba(${c.map(Math.round).join(",")},${a})`;
      // A road's width in metres, as pixels at each zoom.
      const wide = (m: number) => expr(["interpolate", ["exponential", 2], ["zoom"], 14, m / 2.957, 20, m / 0.0462]);
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

      const m = (map = new maplibregl.Map({
        container: box,
        style: {
          version: 8,
          glyphs: "/fonts/{fontstack}/{range}.pbf",
          sources: {},
          layers: [{ id: "ground", type: "background", paint: { "background-color": css(ink) } }],
          light: { anchor: "viewport", color: "#dbe7ff", intensity: 0.34, position: [1.4, 215, 38] },
          // Distance haze in the ground colour, so the far end of the street recedes.
          sky: { "sky-color": css(ink), "horizon-color": css(ink), "fog-color": css(ink), "fog-ground-blend": 0.35, "horizon-fog-blend": 1, "sky-horizon-blend": 1 },
        },
        center: [(BOUNDS[0][0] + BOUNDS[1][0]) / 2, (BOUNDS[0][1] + BOUNDS[1][1]) / 2],
        zoom: 15.6,
        pitch: 0,
        bearing: 0,
        minZoom: 14.8,
        maxZoom: 19.5,
        maxPitch: 70,
        // The map shows this Oxford area only and never leaves it.
        maxBounds: [[-1.2482, 51.7372], [-1.2176, 51.7566]],
        attributionControl: false,
        fadeDuration: 0,
      }));
      m.on("error", (e) => console.error("[map]", e.error));

      m.on("load", () => {
        if (dead) return;
        if (TOKEN) {
          // Darkened satellite imagery under the model, only when a Mapbox token is configured.
          m.addSource("imagery", {
            type: "raster",
            tiles: [`https://api.mapbox.com/v4/mapbox.satellite/{z}/{x}/{y}@2x.jpg90?access_token=${TOKEN}`],
            tileSize: 512,
            maxzoom: 19,
          });
          m.addLayer({
            id: "imagery",
            type: "raster",
            source: "imagery",
            paint: { "raster-brightness-max": 0.42, "raster-saturation": -0.5, "raster-contrast": 0.1 },
          });
        }
        // The street scene: road surfaces, a centre line on the main road, and the agent's routes on top.
        m.addSource("roads", { type: "geojson", data: streets.roads });
        const roadWidth = expr(["match", ["get", "kind"], "main", 11, "street", 6.5, 3.2]);
        m.addLayer({
          id: "roads",
          type: "line",
          source: "roads",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": css(mix(ink, paper, TOKEN ? 0.02 : 0.085)),
            "line-opacity": TOKEN ? 0.55 : 1,
            "line-width": expr(["interpolate", ["exponential", 2], ["zoom"], 14, ["/", roadWidth, 2.957], 20, ["/", roadWidth, 0.0462]]),
          },
        });
        m.addLayer({
          id: "centre-line",
          type: "line",
          source: "roads",
          filter: ["==", ["get", "kind"], "main"],
          paint: { "line-color": css(paper), "line-opacity": 0.3, "line-width": wide(0.35), "line-dasharray": [9, 9] },
        });
        m.addSource("routes", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addLayer({
          id: "route-glow",
          type: "line",
          source: "routes",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": css(accent), "line-opacity": 0.16, "line-width": wide(7), "line-blur": 6 },
        });
        m.addLayer({
          id: "route",
          type: "line",
          source: "routes",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": css(accent),
            "line-opacity": expr(["case", ["==", ["get", "selected"], 1], 1, ["==", ["get", "live"], 1], 0.8, 0.42]),
            "line-width": expr(["case", ["==", ["get", "selected"], 1], 5, 2.5]),
          },
        });
        m.addSource("pulses", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addLayer({
          id: "pulses",
          type: "circle",
          source: "pulses",
          paint: { "circle-color": css(accent), "circle-radius": 6, "circle-stroke-color": css(paper), "circle-stroke-width": 1.5, "circle-pitch-alignment": "map" },
        });
        m.addSource("buildings", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: buildings.map((b) => ({ type: "Feature", id: b.id, properties: { h: b.h }, geometry: { type: "Polygon", coordinates: [b.ring] } })),
          },
        });
        m.addLayer({
          id: "edges",
          type: "line",
          source: "buildings",
          paint: {
            "line-color": expr(["to-color", ["feature-state", "glow"], css(paper)]),
            "line-opacity": expr(["case", ["boolean", ["feature-state", "lit"], false], 0.95, 0.08]),
            "line-width": expr(["case", ["boolean", ["feature-state", "lit"], false], 5, 1]),
          },
        });
        m.addLayer({
          id: "blocks",
          type: "fill-extrusion",
          source: "buildings",
          paint: {
            "fill-extrusion-color": expr([
              "to-color",
              ["feature-state", "body"],
              ["interpolate", ["linear"], ["get", "h"], 6, rgb(mix(ink, paper, 0.15)), 20, rgb(mix(ink, paper, 0.3))],
            ]),
            "fill-extrusion-height": reduced ? expr(["get", "h"]) : 0,
            "fill-extrusion-opacity": TOKEN ? 0.88 : 1,
            "fill-extrusion-vertical-gradient": true,
          },
        });
        m.addSource("columns", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addLayer({
          id: "columns",
          type: "fill-extrusion",
          source: "columns",
          paint: {
            "fill-extrusion-color": expr(["to-color", ["feature-state", "glow"], css(paper)]),
            "fill-extrusion-base": expr(["get", "base"]),
            "fill-extrusion-height": expr(["+", ["get", "base"], ["coalesce", ["feature-state", "h"], 0]]),
            "fill-extrusion-opacity": 0.42,
            "fill-extrusion-vertical-gradient": false,
          },
        });

        // The selected case's route again, faint and dashed over the blocks, so it reads where buildings hide the road.
        m.addLayer({
          id: "route-through",
          type: "line",
          source: "routes",
          filter: ["==", ["get", "selected"], 1],
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": css(accent), "line-opacity": 0.4, "line-width": 2.5, "line-dasharray": [1.5, 2.5] },
        });
        // Street names along the roads, and a few public places. Names come from OpenStreetMap.
        m.addLayer({
          id: "street-names",
          type: "symbol",
          source: "roads",
          filter: ["has", "name"],
          layout: {
            "symbol-placement": "line",
            "symbol-spacing": 340,
            "text-field": ["get", "name"],
            "text-font": ["frontline"],
            "text-transform": "uppercase",
            "text-letter-spacing": 0.14,
            "text-size": expr(["match", ["get", "kind"], "main", 13, 11]),
            "text-max-angle": 40,
          },
          paint: { "text-color": tint(paper, 0.72), "text-halo-color": css(ink), "text-halo-width": 1.6 },
        });
        m.addSource("landmarks", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addLayer({ id: "landmark-dots", type: "circle", source: "landmarks", paint: { "circle-radius": 3, "circle-color": tint(paper, 0.6) } });
        m.addLayer({
          id: "landmark-names",
          type: "symbol",
          source: "landmarks",
          layout: { "text-field": ["get", "name"], "text-font": ["frontline"], "text-size": 12, "text-anchor": "top", "text-offset": [0, 0.7], "text-max-width": 9 },
          paint: { "text-color": tint(paper, 0.6), "text-halo-color": css(ink), "text-halo-width": 1.6 },
        });
        // FAKE: where the agent's routes lead. Demo Council is not a real place; this stands at the map's edge.
        const councilTag = document.createElement("div");
        councilTag.className = "city-council";
        councilTag.textContent = "To Demo Council";
        new maplibregl.Marker({ element: councilTag, anchor: "bottom" }).setLngLat(streets.council).addTo(m);

        const lit = new Map<string, Lit>();
        let routesStale = true;
        // A public place is only named when no case building is within 60 m of it.
        const nameLandmarks = () => {
          const cases = [...lit.values()].map((L) => L.building.at);
          (m.getSource("landmarks") as GeoJSONSource).setData({
            type: "FeatureCollection",
            features: streets.landmarks
              .filter((l) => farFromAll(l.at, cases, 60))
              .map((l) => ({ type: "Feature" as const, properties: { name: l.name }, geometry: { type: "Point" as const, coordinates: l.at } })),
          });
        };
        const paint = (L: Lit) =>
          m.setFeatureState({ source: "buildings", id: L.building.id }, { lit: true, body: css(L.body), glow: css(L.glow) });
        const dress = (L: Lit, c: CaseSummary) => {
          L.tag.dataset.look = L.ring.dataset.look = L.look;
          L.tag.dataset.selected = String(c.id === selectedRef.current);
          L.tag.querySelector(".city-tag__status")!.textContent = tagLabel(c);
          // A collapsed tag shows only its dot, so the button carries its meaning as a label.
          L.tag.setAttribute("aria-label", `${c.site?.tag ?? "Case"}: ${tagLabel(c)}`);
        };
        // The tether from the selected case's tag to the agent panel that describes it.
        const thread = threadRef.current;
        const redraw = () => {
          thread?.classList.remove("is-drawn");
          void thread?.getBoundingClientRect(); // restart the draw-on
          thread?.classList.add("is-drawn");
        };
        const tether = () => {
          const L = lit.get(selectedRef.current);
          const { right } = clear();
          const end = box.clientWidth - right;
          const p = L ? m.project(L.building.at) : null;
          const boxEl = L?.tag.firstElementChild as HTMLElement | null;
          const from = p && boxEl ? p.x + boxEl.offsetWidth / 2 : 0;
          const y = p && boxEl ? p.y - (L!.tag.offsetHeight - boxEl.offsetHeight / 2) : 0;
          const show = !!p && right > 0 && from < end - 24 && y > 0 && y < box.clientHeight;
          if (!thread) return;
          thread.style.opacity = show ? "1" : "0";
          if (!show) return;
          thread.dataset.look = L!.look;
          thread.querySelector("path")!.setAttribute("d", `M${from.toFixed(1)} ${y.toFixed(1)}H${end}`);
          thread.querySelector("rect")!.setAttribute("transform", `translate(${end - 3} ${(y - 3).toFixed(1)})`);
        };
        // One small sheet per drafted item, stacked beside the status: drafted, agreed by the resident,
        // sent for review, reviewed. Each state comes straight from the stored case.
        const sheets = (L: Lit, c: CaseSummary) => {
          const holder = L.tag.querySelector(".city-tag__docs")!;
          const sent = new Map(c.queue.map((q) => [q.draft.id, q.state]));
          // Steps the resident takes themselves are not for the council: they get a ring of their own below.
          const council = c.drafts.filter((d) => d.kind !== "self_help");
          council.forEach((d, i) => {
            let sheet = holder.children[i] as HTMLElement | undefined;
            if (!sheet) {
              sheet = document.createElement("b");
              sheet.style.animationDelay = `${i * 160}ms`;
              holder.appendChild(sheet);
            }
            sheet.dataset.state = sent.get(d.id) === "approved" ? "reviewed" : sent.has(d.id) ? "sent" : c.consent?.draftIds.includes(d.id) ? "agreed" : "drafted";
          });
          while (holder.children.length > council.length) holder.lastElementChild!.remove();
          holder.setAttribute("title", council.length ? `${council.length} drafted ${council.length === 1 ? "item" : "items"} for the council` : "");
          // One ring per self-serve step the agent found: the resident does it today, no caseworker needed.
          const own = Object.values(c.skillResults).filter((r) => r.status === "applies" && r.action.kind === "self_help").length;
          const rings = L.tag.querySelector(".city-tag__own")!;
          while (rings.children.length < own) rings.appendChild(document.createElement("b"));
          while (rings.children.length > own) rings.lastElementChild!.remove();
          rings.setAttribute("title", own ? `${own} ${own === 1 ? "step" : "steps"} the resident does themselves` : "");
        };
        const burst = (L: Lit) => {
          L.ring.classList.remove("is-burst");
          void L.ring.offsetWidth; // restart the one-shot ring
          L.ring.classList.add("is-burst");
        };

        // Camera. One flight at a time; the idle drift only runs between flights.
        let flight = 0;
        let flying = false;
        let drifting = false;
        let orbiting = false;
        let driftBase = BEARING;
        let driftT0 = 0;
        // The part of the map nothing floats over; flights aim at its middle.
        const clear = () => {
          const i = insetRef.current;
          const left = Math.min(i.left ?? 0, box.clientWidth / 3);
          const right = Math.min(i.right ?? 0, box.clientWidth / 2);
          const top = i.top ?? 0;
          const bottom = Math.min(i.bottom ?? 0, box.clientHeight / 2);
          return { left, right, top, bottom, offset: [(left - right) / 2, (top - bottom) / 2] as [number, number] };
        };
        const fly = (to: { center: LngLat; zoom: number; pitch: number; bearing: number; offset?: [number, number] }, ms: number) => {
          const id = ++flight;
          flying = true;
          drifting = false;
          if (reduced) m.easeTo({ ...to, duration: 0 });
          else m.flyTo({ ...to, duration: ms, curve: 1.25, essential: true });
          const done = () => {
            m.off("moveend", done);
            if (id === flight) flying = false;
          };
          if (reduced) flying = false;
          else m.on("moveend", done);
        };
        const overview = (ms: number) => {
          at = null;
          const { left, right, top, bottom } = clear();
          const cam = m.cameraForBounds(BOUNDS, { bearing: BEARING, padding: { top: top + 24, bottom: bottom + 24, left: left + 24, right: right + 24 } });
          const c = cam?.center as { lng: number; lat: number } | undefined;
          fly({ center: c ? [c.lng, c.lat] : [-1.2329, 51.7469], zoom: (cam?.zoom ?? 16.4) + 0.85, pitch: 60, bearing: BEARING }, ms);
        };
        // Where a visited building sits on screen: the middle of the clear part, a little low.
        const aim = (close: boolean): [number, number] => {
          const [dx, dy] = clear().offset;
          return [dx, dy + (close ? 70 : 40)];
        };
        // A case still waiting gets a look from above the roofs; one in conversation gets the close, tilted view.
        const visit = (id: string, L: Lit, ms: number) => {
          at = id;
          const close = L.look !== "red";
          fly({
            center: L.building.at,
            zoom: close ? 17.75 : 17.4,
            pitch: close ? 58 : 58,
            bearing: BEARING + (close ? 30 : 12) * Math.sin(L.building.id),
            offset: aim(close),
          }, ms);
        };

        const columns = () => ({
          type: "FeatureCollection" as const,
          features: [...lit.values()].map((L) => ({
            type: "Feature" as const,
            id: L.columnId,
            properties: { base: L.building.h },
            geometry: { type: "Polygon" as const, coordinates: [square(L.building.at, 1)] },
          })),
        });

        const sync = (list: CaseSummary[]) => {
          let added = false;
          const now = performance.now();
          for (const c of list) {
            if (!c.site) continue;
            const next = lookOf(c.status);
            let L = lit.get(c.id);
            if (!L) {
              const building = snap(buildings, c.site);
              const tag = document.createElement("button");
              tag.type = "button";
              tag.className = "city-tag";
              tag.innerHTML =
                '<span class="city-tag__box"><span class="city-tag__title"></span><span class="city-tag__state"><i></i><span class="city-tag__status"></span><span class="city-tag__docs"></span><span class="city-tag__own"></span></span></span><span class="city-tag__stalk"></span>';
              tag.querySelector(".city-tag__title")!.textContent = c.site.tag;
              tag.addEventListener("click", (e) => {
                e.stopPropagation();
                handlers.current.onSelect(c.id);
              });
              const ring = document.createElement("div");
              ring.className = "city-ring";
              ring.innerHTML = "<i></i><i></i><i></i>";
              L = {
                building, columnId: lit.size + 1, look: next, body: bodyOf[next], glow: glowOf[next], column: 0, tween: null, tag, ring,
                route: streets.route(building.at), drawn: next === "red" ? 0 : 1, sentAt: 0,
                markers: [
                  new maplibregl.Marker({ element: ring, pitchAlignment: "map", rotationAlignment: "map" }).setLngLat(building.at).addTo(m),
                  new maplibregl.Marker({ element: tag, anchor: "bottom" }).setLngLat(building.at).addTo(m),
                ],
              };
              lit.set(c.id, L);
              added = true;
              paint(L);
            } else if (L.look !== next) {
              const was = L.look;
              L.tween = { body: [L.body, bodyOf[next]], glow: [L.glow, glowOf[next]], t0: now, ms: reduced ? 1 : next === "green" ? 1800 : 900 };
              L.look = next;
              if (next === "red") L.drawn = 0;           // back to an unanswered signal: no agent, no route
              if (next === "outline") L.sentAt = now;    // the referral leaves for the council
              routesStale = true;
              burst(L);
              if (c.id === selectedRef.current) {
                redraw();
                // First message on the selected case: fly in and tilt. Fully reviewed: let the green land, then pull back.
                if (was === "red") visit(c.id, L, 2600);
                if (next === "green") timers.push(setTimeout(() => overview(3000), 2600));
              }
            }
            dress(L, c);
            sheets(L, c);
          }
          if (added) {
            (m.getSource("columns") as GeoJSONSource).setData(columns());
            nameLandmarks();
            routesStale = true;
          }
        };

        const select = (id: string) => {
          for (const [caseId, L] of lit) L.tag.dataset.selected = String(caseId === id);
          routesStale = true;
          redraw();
          const L = lit.get(id);
          if (L) visit(id, L, 2400);
          else overview(2400);
        };

        m.on("click", "blocks", (e) => {
          const hit = e.features?.[0]?.id;
          for (const [caseId, L] of lit) if (L.building.id === hit) handlers.current.onSelect(caseId);
        });

        const t0 = performance.now();
        let risen = reduced;
        let hadPulses = false;
        const frame = (now: number) => {
          raf = requestAnimationFrame(frame);
          let rise = 1;
          if (!risen) {
            // The model rises once when the console opens.
            rise = ease(Math.min(1, (now - t0) / 1800));
            m.setPaintProperty("blocks", "fill-extrusion-height", expr(["*", ["get", "h"], rise]));
            risen = rise === 1;
          }
          for (const L of lit.values()) {
            if (L.tween) {
              const k = ease(Math.min(1, (now - L.tween.t0) / L.tween.ms));
              L.body = mix(L.tween.body[0], L.tween.body[1], k);
              L.glow = mix(L.tween.glow[0], L.tween.glow[1], k);
              if (k === 1) L.tween = null;
              paint(L);
            }
            // The light breathes only while the case is live: a signal nobody has picked up, or an agent at work.
            const live = !reduced && (L.look === "red" || L.look === "amber");
            const target = COLUMN[L.look] * rise * (live ? 1 + 0.14 * Math.sin(now / (L.look === "red" ? 380 : 900) + L.columnId) : 1);
            L.column += (target - L.column) * (reduced ? 1 : 0.12);
            m.setFeatureState({ source: "columns", id: L.columnId }, { glow: css(L.glow), h: L.column });
          }
          // The agent's planned way to the council: drawn once an agent picks the case up, kept after the
          // referral is sent, with one pulse travelling along it at that moment.
          const pulses: LngLat[] = [];
          for (const L of lit.values()) {
            if (!L.route || L.look === "red") continue;
            if (L.drawn < 1) {
              L.drawn = reduced ? 1 : Math.min(1, L.drawn + 1 / 90);
              routesStale = true;
            }
            const k = L.sentAt ? (now - L.sentAt) / 1800 : 1;
            if (k < 1 && !reduced) pulses.push(partOf(L.route, ease(k)).at(-1)!);
          }
          if (routesStale) {
            routesStale = false;
            (m.getSource("routes") as GeoJSONSource).setData({
              type: "FeatureCollection",
              features: [...lit.entries()].flatMap(([caseId, L]) =>
                L.route && L.drawn > 0 && L.look !== "red"
                  ? [{
                      type: "Feature" as const,
                      properties: { live: L.look === "amber" ? 1 : 0, selected: caseId === selectedRef.current ? 1 : 0 },
                      geometry: { type: "LineString" as const, coordinates: partOf(L.route, ease(L.drawn)) },
                    }]
                  : []),
            });
          }
          if (pulses.length > 0 || hadPulses) {
            hadPulses = pulses.length > 0;
            (m.getSource("pulses") as GeoJSONSource).setData({
              type: "FeatureCollection",
              features: pulses.map((coordinates) => ({ type: "Feature" as const, properties: {}, geometry: { type: "Point" as const, coordinates } })),
            });
          }
          const idle = !reduced && !flying && !m.isMoving() && now - lastUser > 8000;
          // While an agent is at work on the selected case the camera circles its building; otherwise it sways.
          const chosen = lit.get(selectedRef.current);
          const orbit = idle && chosen?.look === "amber" && at === selectedRef.current;
          if (idle && (!drifting || orbit !== orbiting)) {
            driftBase = m.getBearing();
            driftT0 = now;
          }
          drifting = idle;
          orbiting = orbit;
          if (orbit) m.easeTo({ center: chosen!.building.at, bearing: driftBase + ((now - driftT0) / 1000) * 3, offset: aim(true), duration: 0 });
          else if (drifting) m.setBearing(driftBase + 5 * Math.sin((now - driftT0) / 7000));
          tether();
        };

        apiRef.current = { sync, select };
        sync(casesRef.current);
        overview(3600);
        raf = requestAnimationFrame(frame);
      });
    })().catch((e) => {
      console.warn("[map] falling back to the flat drawing:", e);
      if (!dead) handlers.current.onFail();
    });

    return () => {
      dead = true;
      apiRef.current = null;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      box.removeEventListener("pointerdown", touched);
      box.removeEventListener("wheel", touched);
      map?.remove();
    };
  }, []);

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <div className="absolute inset-0">
        <div ref={boxRef} className="h-full w-full" />
      </div>
      <svg ref={threadRef} className="city-thread pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        <path pathLength={1} />
        <rect width={6} height={6} />
      </svg>
      <ul className="city-legend pointer-events-none absolute text-xs text-muted" aria-label="Map key" style={{ left: (inset.left ?? 0) + 16, top: (inset.top ?? 0) + 12 }}>
        {LEGEND.map(([look, status]) => <li key={look} data-look={look}><i />{STATUS_LABEL[status]}</li>)}
      </ul>
      <p className="pointer-events-none absolute text-xs text-muted" style={{ left: (inset.left ?? 0) + 16, bottom: (inset.bottom ?? 0) + 8 }}>
        © OpenStreetMap contributors. Block heights are illustrative.{TOKEN ? " Imagery © Mapbox © Maxar." : ""}
      </p>
    </div>
  );
}
