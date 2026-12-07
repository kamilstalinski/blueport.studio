import type { Metadata } from "next";
import Link from "next/link";

import { PageHead } from "@/components/pages/PageHead";
import { Arrow } from "@/components/ui/Arrow";

export const metadata: Metadata = { title: "Nie ma takiej strony", robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <PageHead title="Nie ma takiej strony" lede="Adres mógł się zmienić albo zawiera literówkę. Wróć na stronę główną albo zobacz ofertę." />
      <section className="bp-sec bp-sec--tight bp-404">
        <div className="bp-shell bp-grid">
          <div className="bp-rows-act">
            <Link className="bp-row-act bp-row-act--primary" href="/">
              Strona główna <Arrow />
            </Link>
            <Link className="bp-row-act" href="/oferta">
              Zobacz ofertę <Arrow />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
