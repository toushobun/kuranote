"use client";

import { useEffect, useRef } from "react";

import Stack from "@mui/material/Stack";

import { InlineLoading } from "atoms/ui/InlineLoading/InlineLoading";

/**
 * 底部抽屉的 paper 禁止滚动，实际滚动的是内层 body，所以按最近的纵向滚动祖先寻找 root。
 * html / body 不算：html 设了 overflow-x: hidden 时 overflow-y 会被算成 auto，
 * 以它为 root 时观察范围是整页高度，页尾永远「可见」，会一页接一页全部读完。
 * 页面本身滚动时用视口（null）。
 */
function findScrollRoot(element: HTMLElement): HTMLElement | null {
  let root = element.parentElement;
  while (root && root !== document.body && root !== document.documentElement) {
    const overflowY = window.getComputedStyle(root).overflowY;
    if (overflowY === "auto" || overflowY === "scroll") return root;
    root = root.parentElement;
  }
  return null;
}

/** 页尾进入当前滚动容器的可视范围时加载下一页。 */
export function LoadMoreOnVisible({
  enabled,
  isLoading,
  onVisible,
}: {
  enabled: boolean;
  isLoading: boolean;
  onVisible: () => void;
}) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const onVisibleRef = useRef(onVisible);

  useEffect(() => {
    onVisibleRef.current = onVisible;
  }, [onVisible]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (
      !enabled ||
      isLoading ||
      !sentinel ||
      typeof IntersectionObserver === "undefined"
    )
      return;

    const root = findScrollRoot(sentinel);

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) onVisibleRef.current();
      },
      { root, rootMargin: "0px 0px 75% 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [enabled, isLoading]);

  if (!enabled) return null;

  return (
    <Stack ref={sentinelRef} sx={{ minHeight: 40 }}>
      {isLoading ? <InlineLoading /> : null}
    </Stack>
  );
}
