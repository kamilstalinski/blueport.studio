"use client";

import dynamic from "next/dynamic";

/* loaded after hydration; Grainient pauses itself while its section is off screen */
const Grainient = dynamic(() => import("@/components/backgrounds/Grainient"), { ssr: false });

/* black up to the brand blue, held dark so the grey body text keeps its contrast */
const COLORS = ["#000000", "#03050A", "#0A1230", "#14246A", "#1A2F7E"];

/** React Bits Grainient filling a black section from behind (Oferta, Plan), under a fade to black at both edges
    so the section still meets its neighbours on a clean black line. The paint is one screen tall and sticky, so the
    tall Oferta section never needs a canvas its full height. */
export function SectionGrainient() {
  return (
    <div className="bp-sec-grain" aria-hidden="true">
      <div className="bp-sec-grain__paint">
        <Grainient colors={COLORS} angle={165} flow={2} silk={0.81} grainAmount={0.1} bands={2} scale={1.95} speed={1.25} grainSize={1} intro={false} />
      </div>
    </div>
  );
}
