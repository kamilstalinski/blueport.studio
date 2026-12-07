"use client";

import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";
import type { ReactNode } from "react";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

export function SmoothScroll({ children }: { children: ReactNode }) {
  // smoothed wheel scrolling is motion too: under "reduce motion" the browser scrolls natively (useLenis() is then undefined)
  if (usePrefersReducedMotion()) return <>{children}</>;
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.06,
        duration: 1.4,
        smoothWheel: true,
        wheelMultiplier: 0.85,
        touchMultiplier: 0.85,
      }}
    >
      {children}
    </ReactLenis>
  );
}
