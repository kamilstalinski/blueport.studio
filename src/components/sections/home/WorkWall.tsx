import Image from "next/image";
import Link from "next/link";

import { Arrow } from "@/components/ui/Arrow";
import { WORK_SITES } from "@/constants/work";
import { WorksPin } from "./WorksPin";

// Unique Ideas, Polaqua, Dobre Precle: one site per column
const COLUMNS = WORK_SITES.slice(0, 3).map((site) => [site]);

/** Three client sites in three equal columns, each screenshot uncropped with its name under it; the middle column
    sits lower and the columns drift against each other while scrolling (bp.css). */
export function WorkWall() {
  return (
    <section className="bp-sec bp-works" id="realizacje" aria-labelledby="works-h">
      <WorksPin />
      <div className="bp-shell bp-grid">
        <div className="bp-sec-head">
          <h2 id="works-h">Ostatnie realizacje stron internetowych</h2>
          <p>Fundacja, hurtownia uzdatniania wody i sieć punktów z preclami.</p>
        </div>
        <div className="bp-collage">
          {COLUMNS.map((sites) => (
            <div key={sites[0].slug} className="bp-collage-col">
              {sites.map((site) => (
                <Link key={site.slug} href={`/realizacje/${site.slug}`} className="bp-collage-tile">
                  <span className="bp-collage-shot">
                    <Image src={site.image} alt={`${site.name}, strona ${site.domain}`} width={1200} height={1057} sizes="(max-width: 1023px) 50vw, 34vw" />
                  </span>
                  <span className="bp-collage-cap">
                    <b>{site.name}</b>
                    <span className="bp-mono" translate="no">{site.domain}</span>
                    <Arrow />
                  </span>
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="bp-rows-act">
          <Link className="bp-row-act" href="/realizacje">
            Wszystkie realizacje <Arrow />
          </Link>
        </div>
      </div>
    </section>
  );
}
