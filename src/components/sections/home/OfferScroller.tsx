"use client";

import { useScroll, useMotionValueEvent } from "framer-motion";
import { useLenis } from "lenis/react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

import { OfferAiDiagram } from "@/components/sections/offer/OfferAiDiagram";
import { Arrow, Lock } from "@/components/ui/Arrow";
import type { SERVICES } from "@/constants/services";
import { WORK_SITES } from "@/constants/work";

/** A real site of the kind, as ServiceProof shows it on the service page. */
function SiteWin({ slug }: { slug: (typeof WORK_SITES)[number]["slug"] }) {
  const site = WORK_SITES.find((s) => s.slug === slug)!;
  return (
    <div className="bp-win bp-svc-win">
      <div className="bp-win-bar">
        <Lock />
        <span className="bp-url bp-mono" translate="no">{site.domain}</span>
      </div>
      <div className="bp-view">
        <Image src={site.image} alt="" fill sizes="(max-width: 1023px) 0px, 640px" />
      </div>
    </div>
  );
}

/** The ad and the page it leads to, drawn in the /oferta hero's hand (offer.css styles the shapes). */
function AdArt() {
  return (
    <svg viewBox="0 0 430 260" fill="none" shapeRendering="crispEdges">
      <rect className="bp-box" x="8" y="40" width="130" height="150" />
      <rect className="bp-fill" x="20" y="52" width="106" height="66" />
      <rect className="bp-bar" x="20" y="130" width="80" height="8" />
      <rect className="bp-dim" x="20" y="146" width="62" height="6" />
      <rect className="bp-cta" x="20" y="164" width="46" height="14" />
      <rect className="bp-box" x="170" y="8" width="252" height="244" />
      <line className="bp-hair" x1="170" y1="32" x2="422" y2="32" />
      <rect className="bp-bar" x="182" y="16" width="34" height="8" />
      <rect className="bp-cta" x="392" y="15" width="20" height="10" />
      <rect className="bp-fill" x="182" y="44" width="228" height="78" />
      <rect className="bp-bar" x="196" y="58" width="120" height="9" />
      <rect className="bp-dim" x="196" y="74" width="90" height="6" />
      <rect className="bp-cta" x="196" y="96" width="50" height="12" />
      <rect className="bp-fill" x="182" y="134" width="228" height="106" />
      <rect className="bp-field" x="196" y="148" width="96" height="14" />
      <rect className="bp-field" x="300" y="148" width="96" height="14" />
      <rect className="bp-field" x="196" y="170" width="200" height="30" />
      <rect className="bp-goal" x="196" y="212" width="50" height="14" />
      <path className="bp-route" pathLength={1} d="M43 178 V210 H156 V102 H196" />
    </svg>
  );
}

const ART: Record<(typeof SERVICES)[number]["slug"], React.ReactNode> = {
  "strony-www": <SiteWin slug="vilmart" />,
  "sklepy-internetowe": <SiteWin slug="spavalnia" />,
  "reklamy-meta-google": <AdArt />,
  "wdrozenia-ai": <OfferAiDiagram />,
};

/** Service names in big type (cols 1–2); scroll, hover or focus picks the active one, whose picture the sticky panel (cols 3–4) shows. */
export function OfferScroller({ services }: { services: typeof SERVICES }) {
  const listRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const lenis = useLenis();
  const n = services.length;
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start center", "end center"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => setActive(Math.min(n - 1, Math.floor(p * n))));
  // keyboard focus: centre the row, where the scroll position itself makes it active, so the next scroll event keeps it
  const focusItem = (el: HTMLElement, i: number) => {
    setActive(i);
    const li = el.closest("li");
    if (!li || !el.matches(":focus-visible") || !matchMedia("(min-width: 1024px)").matches) return;
    // through Lenis, or its running wheel animation would scroll straight back
    const y = scrollY + li.getBoundingClientRect().top - (innerHeight - li.offsetHeight) / 2;
    if (lenis) lenis.scrollTo(y, { immediate: true });
    else scrollTo(0, y);
  };

  return (
    <>
      <ul ref={listRef} className="bp-offer-list">
        {services.map((service, i) => (
          <li key={service.slug} className="bp-offer-item" data-active={i === active ? "" : undefined} onMouseEnter={() => setActive(i)} onFocus={(e) => focusItem(e.target, i)}>
            <Link href={`/oferta/${service.slug}`}>
              <b>
                {service.name} <Arrow />
              </b>
              <span>{service.problem}</span>
            </Link>
          </li>
        ))}
      </ul>
      {/* pictures only: every word is in the list */}
      <div className="bp-offer-panel" aria-hidden="true">
        {services.map((service, i) => (
          <div key={service.slug} className="bp-offer-art" data-slug={service.slug} data-active={i === active ? "" : undefined}>
            {ART[service.slug]}
          </div>
        ))}
      </div>
    </>
  );
}
