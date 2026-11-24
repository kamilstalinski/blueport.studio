import Link from "next/link";

import { Arrow } from "@/components/ui/Arrow";
import { SERVICES } from "@/constants/services";
import { OfferScroller } from "./OfferScroller";
import { SectionGrainient } from "./SectionGrainient";

/** The heading over the four services in big type; the active one (scroll, hover, focus) shows its picture in the sticky panel. */
export function HomeOffer() {
  return (
    <section className="bp-sec bp-home-offer" aria-labelledby="home-offer-h">
      <SectionGrainient />
      <div className="bp-shell bp-grid">
        <div className="bp-home-offer-head">
          <h2 id="home-offer-h">Strony, sklepy, reklamy i AI dla małych firm</h2>
          <p>Każdą usługę zaczynamy od rozmowy o tym, czego potrzebuje Twoja firma.</p>
        </div>
        <OfferScroller services={SERVICES} />
        <div className="bp-rows-act bp-home-offer-all">
          <Link className="bp-row-act" href="/oferta">
            Cała oferta <Arrow />
          </Link>
        </div>
      </div>
    </section>
  );
}
