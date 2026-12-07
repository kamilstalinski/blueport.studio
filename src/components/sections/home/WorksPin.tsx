"use client";

import { useEffect } from "react";

/** Sets --bp-pin on #realizacje to (viewport height - section height), so `position: sticky; top: var(--bp-pin)` holds
    the section by its bottom edge while Plan scrolls over it (bp.css). Without JS the variable is unset and nothing pins. */
export function WorksPin() {
  useEffect(() => {
    const section = document.getElementById("realizacje");
    if (!section) return;
    const set = () => section.style.setProperty("--bp-pin", `${Math.min(0, window.innerHeight - section.offsetHeight)}px`);
    const observer = new ResizeObserver(set);
    observer.observe(section);
    window.addEventListener("resize", set);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", set);
    };
  }, []);
  return null;
}
