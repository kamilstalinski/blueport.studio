"use client";

import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";
import type { ReactNode } from "react";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

export function SmoothScroll({ children }: { children: ReactNode }) {
  // ReactLenis stays mounted either way: swapping the wrapper would remount the whole page right after hydration
  // (the server always renders "no preference"). Under "reduce motion" only the smoothing goes, so the wheel scrolls natively.
  const reduce = usePrefersReducedMotion();
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.06,
        duration: 1.4,
        smoothWheel: !reduce,
        wheelMultiplier: 0.85,
        touchMultiplier: 0.85,
      }}
    >
      {children}
    </ReactLenis>
  );
}
