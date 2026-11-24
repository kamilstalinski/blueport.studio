"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { InView } from "@/components/ui/InView";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { TESTIMONIALS } from "@/constants/testimonials";

export function QuotesCarousel({ items }: { items: typeof TESTIMONIALS }) {
  const track = useRef<HTMLUListElement>(null);
  const reduce = usePrefersReducedMotion();
  const [edge, setEdge] = useState({ start: true, end: false });

  const sync = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 1, end: el.scrollLeft > el.scrollWidth - el.clientWidth - 1 });
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [sync]);

  const move = (dir: 1 | -1) => {
    const el = track.current;
    if (!el?.firstElementChild) return;
    el.scrollBy({ left: dir * el.firstElementChild.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className="bp-quote-stage">
      <InView className="bp-quote-reveal" margin="0px 0px -25% 0px" threshold={0}>
        {/* tabIndex: a scroll container must be keyboard reachable so arrow keys can pan it */}
        <ul ref={track} className="bp-quote-track" tabIndex={0} aria-label="Opinie klientów" onScroll={sync} data-lenis-prevent-wheel>
          {items.map((item) => (
            <li key={item.slug}>
              <figure className="bp-quote">
                <blockquote>„{item.quote}”</blockquote>
                <figcaption>
                  <b>{item.author}</b>
                  <span>{item.place}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </InView>
      <div className="bp-quote-nav">
        <button type="button" aria-label="Poprzednia opinia" disabled={edge.start} onClick={() => move(-1)}>←</button>
        <button type="button" aria-label="Następna opinia" disabled={edge.end} onClick={() => move(1)}>→</button>
      </div>
    </div>
  );
}
