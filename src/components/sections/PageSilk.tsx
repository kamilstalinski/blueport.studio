"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";

/* loaded after hydration so the shader never competes with the h1 for LCP */
const Silk = dynamic(() => import("@/components/backgrounds/Silk"), { ssr: false });

const MAX_BLUR_PX = 28;

/** The homepage's ground: React Bits Silk fixed behind every section, in the brand blue held dark (its brightest fold
    is #1A2F7E, which keeps the grey body text readable) with a faint Sygnał accent on the brightest folds. It blurs
    as the hero scrolls away, under a dark vignette that keeps the colour off the page edges. */
export function PageSilk() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const hero = document.getElementById("hero");
    if (!layer || !hero) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.offsetHeight)));
      layer.style.setProperty("--bg-blur", `${(progress * MAX_BLUR_PX).toFixed(1)}px`);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={layerRef} className="bp-page-bg" aria-hidden="true">
      <div className="bp-page-bg__paint">
        <Silk color="#1A2F7E" accent="#FF5A1F" accentStrength={0.28} speed={3} scale={1} rotation={0.35} noiseIntensity={0.7} />
      </div>
    </div>
  );
}
