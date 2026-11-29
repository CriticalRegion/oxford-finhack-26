"use client";

import { useState } from "react";
import type { CaseSummary } from "@contracts/types";
import { CityMap } from "./map/CityMap";
import { FlatMap } from "./map/FlatMap";
import { Simulation } from "./sim/Simulation";

export function MapLayer(props: { cases: CaseSummary[]; selectedId: string; onSelect: (id: string) => void }) {
  // The 3D street needs WebGL; without it the flat footprint drawing still shows every case.
  const [flat, setFlat] = useState(false);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {flat ? <FlatMap {...props} /> : <CityMap {...props} onFail={() => setFlat(true)} />}
      <Simulation cases={props.cases} />
    </div>
  );
}
