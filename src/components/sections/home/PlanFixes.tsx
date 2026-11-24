"use client";

import { useState } from "react";
import { InView } from "@/components/ui/InView";
import { PlanArt, type PlanZone } from "./PlanArt";

const FIXES: readonly { was: string; now: string; zone: PlanZone }[] = [
  { was: "Nie widać Cię w Google", now: "Struktura i treść pisane pod wyszukiwanie lokalne", zone: "google" },
  { was: "Strona ładuje się wieki", now: "Optymalizacja szybkości przed publikacją", zone: "speed" },
  { was: "Nikt się nie kontaktuje", now: "Formularz i ścieżka kontaktu w centrum układu", zone: "contact" },
];

/** Accordion (always one open) in column 1, the sticky page plan in columns 2-4. `children` is the server-rendered heading and lead. */
export function PlanFixes({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(0);
  return (
    <>
      <div className="bp-plan-copy">
        {children}
        <ul className="bp-fixes">
          {FIXES.map((fix, i) => (
            <li key={fix.zone} data-open={i === open ? "" : undefined}>
              <h3>
                <button type="button" id={`fix-b-${fix.zone}`} aria-expanded={i === open} aria-controls={`fix-p-${fix.zone}`} onClick={() => setOpen(i)}>
                  <s>{fix.was}</s>
                </button>
              </h3>
              <div id={`fix-p-${fix.zone}`} role="region" aria-labelledby={`fix-b-${fix.zone}`} hidden={i !== open}>
                <p>{fix.now}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <figure className="bp-plan-art">
        {/* data-in (InView) draws the route once the plan is on screen */}
        <InView className="bp-plan-draw">
          <PlanArt focus={FIXES[open].zone} />
        </InView>
        <figcaption>Ścieżka od pierwszego ekranu do formularza. Rysujemy ją przed projektem graficznym.</figcaption>
      </figure>
    </>
  );
}
