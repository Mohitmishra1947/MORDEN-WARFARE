"use client";

import { useEffect, useState } from "react";

export interface ScrollMotionState {
  scrollY: number;
  progress: number; // 0..1 normalized page scroll
}

/**
 * Tracks window scroll position and normalized scroll progress using rAF throttling.
 */
export function useScrollMotion(): ScrollMotionState {
  const [state, setState] = useState<ScrollMotionState>({
    scrollY: 0,
    progress: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    let frameId: number | null = null;

    const update = () => {
      frameId = null;
      const scrollY = window.scrollY || 0;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
      setState({ scrollY, progress });
    };

    const onScroll = () => {
      if (frameId === null) {
        frameId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return state;
}
