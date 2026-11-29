"use client";

// The street as a 3D block model: the OpenStreetMap footprints extruded, each case building lit by the
// status the store returned. Apart from a slow camera drift, nothing here moves on its own account:
// every colour change, ring and camera flight follows a stored status (MASTER_PROMPT s10, layer 3).
import { useEffect, useRef } from "react";
import type { GeoJSONSource, Map as MlMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { CaseStatus, CaseSummary } from "@contracts/types";
import { STATUS_LABEL } from "@/components/StatusTag";
import { BOUNDS, grid, loadBuildings, snap, square, type Building, type LngLat } from "./buildings";
import "./city.css";

type RGB = [number, number, number];
type Look = "red" | "amber" | "outline" | "green";
const lookOf = (s: CaseStatus): Look =>
  s === "New" ? "red" : s === "Assessing" || s === "Awaiting response" ? "amber" : s === "Needs review" ? "outline" : "green";

const PANEL = 560; // the agent panel floats over the right of the map (ConsoleApp)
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
  tag: HTMLElement;
  ring: HTMLElement;
  markers: Marker[];
}

export function CityMap({
  cases,
  selectedId,
  onSelect,
  onFail,
}: {
  cases: CaseSummary[];
  selectedId: string;
  onSelect: (id: string) => void;
  onFail: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<{ sync(list: CaseSummary[]): void; select(id: string): void } | null>(null);
  const casesRef = useRef(cases);
  const selectedRef = useRef(selectedId);
  const handlers = useRef({ onSelect, onFail });

  useEffect(() => {
    handlers.current = { onSelect, onFail };
  }, [onSelect, onFail]);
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
    const touched = () => { lastUser = performance.now(); };
    let lastUser = -1e9;
    box.addEventListener("pointerdown", touched);
    box.addEventListener("wheel", touched, { passive: true });

    (async () => {
      const [{ default: maplibregl }, buildings] = await Promise.all([import("maplibre-gl"), loadBuildings()]);
      if (dead) return;
      const style = getComputedStyle(box);
      const tone = (name: string) => hex(style.getPropertyValue(name));
      const ink = tone("--ink");
      const raise = tone("--ink-raise");
      const paper = tone("--paper");
      const green = tone("--signal-green");
      // Needs review keeps the design's "green outline": the body stays dark, the edge and light are green.
      const bodyOf: Record<Look, RGB> = { red: tone("--signal-red"), amber: tone("--signal-amber"), outline: mix(raise, green, 0.3), green };
      const glowOf: Record<Look, RGB> = { ...bodyOf, outline: green };
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

      const m = (map = new maplibregl.Map({
        container: box,
        style: {
          version: 8,
          sources: {},
          layers: [{ id: "ground", type: "background", paint: { "background-color": css(ink) } }],
          light: { anchor: "viewport", color: "#dbe7ff", intensity: 0.34, position: [1.4, 215, 38] },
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
        m.addSource("grid", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: grid().map((coordinates) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates } })),
          },
        });
        m.addLayer({ id: "grid", type: "line", source: "grid", paint: { "line-color": css(paper), "line-opacity": TOKEN ? 0 : 0.05, "line-width": 1 } });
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
              ["interpolate", ["linear"], ["get", "h"], 6, rgb(mix(ink, raise, 0.9)), 20, rgb(mix(raise, paper, 0.16))],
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
            "fill-extrusion-opacity": 0.5,
            "fill-extrusion-vertical-gradient": false,
          },
        });

        const lit = new Map<string, Lit>();
        const paint = (L: Lit) =>
          m.setFeatureState({ source: "buildings", id: L.building.id }, { lit: true, body: css(L.body), glow: css(L.glow) });
        const dress = (L: Lit, c: CaseSummary) => {
          L.tag.dataset.look = L.ring.dataset.look = L.look;
          L.tag.dataset.selected = String(c.id === selectedRef.current);
          L.tag.querySelector(".city-tag__status")!.textContent = STATUS_LABEL[c.status];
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
        let driftBase = BEARING;
        let driftT0 = 0;
        const panel = () => Math.min(PANEL, box.clientWidth / 2);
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
          const cam = m.cameraForBounds(BOUNDS, { bearing: BEARING, padding: { top: 24, bottom: 24, left: 24, right: panel() + 24 } });
          const c = cam?.center as { lng: number; lat: number } | undefined;
          fly({ center: c ? [c.lng, c.lat] : [-1.2329, 51.7469], zoom: (cam?.zoom ?? 16.4) + 0.72, pitch: 58, bearing: BEARING }, ms);
        };
        // A case still waiting gets a look from above the roofs; one in conversation gets the close, tilted view.
        const visit = (L: Lit, ms: number) => {
          const close = L.look !== "red";
          fly({
            center: L.building.at,
            zoom: close ? 18.35 : 17.7,
            pitch: close ? 66 : 60,
            bearing: BEARING + (close ? 34 : 12) * Math.sin(L.building.id),
            offset: [-panel() / 2, close ? 60 : 30],
          }, ms);
        };

        const columns = () => ({
          type: "FeatureCollection" as const,
          features: [...lit.values()].map((L) => ({
            type: "Feature" as const,
            id: L.columnId,
            properties: { base: L.building.h },
            geometry: { type: "Polygon" as const, coordinates: [square(L.building.at, 1.8)] },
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
                '<span class="city-tag__box"><span class="city-tag__title"></span><span class="city-tag__state"><i></i><span class="city-tag__status"></span></span></span><span class="city-tag__stalk"></span>';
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
              burst(L);
              if (c.id === selectedRef.current) {
                // First message on the selected case: fly in and tilt. Fully reviewed: let the green land, then pull back.
                if (was === "red") visit(L, 2600);
                if (next === "green") timers.push(setTimeout(() => overview(3000), 2600));
              }
            }
            dress(L, c);
          }
          if (added) (m.getSource("columns") as GeoJSONSource).setData(columns());
        };

        const select = (id: string) => {
          for (const [caseId, L] of lit) L.tag.dataset.selected = String(caseId === id);
          const L = lit.get(id);
          if (L) visit(L, 2400);
          else overview(2400);
        };

        m.on("click", "blocks", (e) => {
          const hit = e.features?.[0]?.id;
          for (const [caseId, L] of lit) if (L.building.id === hit) handlers.current.onSelect(caseId);
        });

        const t0 = performance.now();
        let risen = reduced;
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
          const idle = !reduced && !flying && !m.isMoving() && now - lastUser > 8000;
          if (idle && !drifting) {
            driftBase = m.getBearing();
            driftT0 = now;
          }
          drifting = idle;
          if (drifting) m.setBearing(driftBase + 5 * Math.sin((now - driftT0) / 7000));
        };

        apiRef.current = { sync, select };
        sync(casesRef.current);
        overview(3600);
        raf = requestAnimationFrame(frame);
      });
    })().catch((e) => {
      console.error("[map] falling back to the flat drawing:", e);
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
      <p className="pointer-events-none absolute bottom-2 left-4 text-xs text-muted">
        © OpenStreetMap contributors. Block heights are illustrative.{TOKEN ? " Imagery © Mapbox © Maxar." : ""}
      </p>
    </div>
  );
}
