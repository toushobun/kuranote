"use client";

import { useLayoutEffect } from "react";

export function useLockWindowScroll(open: boolean) {
  useLayoutEffect(() => {
    if (!open) return;

    const scrollY = window.scrollY;
    const visualViewport = window.visualViewport;
    const restoreScroll = () => {
      if (window.scrollY !== scrollY) {
        window.scrollTo(window.scrollX, scrollY);
      }
    };

    window.addEventListener("scroll", restoreScroll);
    visualViewport?.addEventListener("resize", restoreScroll);

    return () => {
      window.removeEventListener("scroll", restoreScroll);
      visualViewport?.removeEventListener("resize", restoreScroll);
      restoreScroll();
    };
  }, [open]);
}
