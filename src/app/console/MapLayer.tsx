"use client";

import { useState } from "react";
import type { CaseSummary } from "@contracts/types";
import { CityMap, type Inset } from "./map/CityMap";
import { Feed } from "./map/Feed";
import { FlatMap } from "./map/FlatMap";
import { Simulation } from "./sim/Simulation";

export function MapLayer({ inset, ...props }: {
  cases: CaseSummary[];
  selectedId: string;
  onSelect: (id: string) => void;
  inset?: Inset; // px of the map that other panels cover; default: the agent panel on the right
}) {
  // The 3D street needs WebGL; without it the flat footprint drawing still shows every case.
  const [flat, setFlat] = useState(false);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {flat ? <FlatMap {...props} inset={inset} /> : <CityMap {...props} inset={inset} onFail={() => setFlat(true)} />}
      <Feed cases={props.cases} left={inset?.left} />
      <Simulation cases={props.cases} left={inset?.left} bottom={inset?.bottom} />
    </div>
  );
}
