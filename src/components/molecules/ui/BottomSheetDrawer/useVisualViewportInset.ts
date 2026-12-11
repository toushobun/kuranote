"use client";

import { useSyncExternalStore } from "react";

type ViewportInset = { inset: number; height: number | null };

const emptyViewport: ViewportInset = { inset: 0, height: null };
let snapshot = emptyViewport;

function getSnapshot(): ViewportInset {
  const viewport = window.visualViewport;
  if (!viewport) return emptyViewport;

  const height = viewport.height;
  const inset = Math.max(0, window.innerHeight - (height + viewport.offsetTop));
  // useSyncExternalStore 要求未变化的快照保持引用稳定。
  if (snapshot.inset !== inset || snapshot.height !== height) {
    snapshot = { inset, height };
  }
  return snapshot;
}

function getEmptySnapshot() {
  return emptyViewport;
}

function subscribe(onChange: () => void) {
  const viewport = window.visualViewport;
  viewport?.addEventListener("resize", onChange);
  viewport?.addEventListener("scroll", onChange);
  return () => {
    viewport?.removeEventListener("resize", onChange);
    viewport?.removeEventListener("scroll", onChange);
  };
}

function subscribeClosed() {
  return () => {};
}

export function useVisualViewportInset(open: boolean): ViewportInset {
  return useSyncExternalStore(
    open ? subscribe : subscribeClosed,
    open ? getSnapshot : getEmptySnapshot,
    getEmptySnapshot,
  );
}
