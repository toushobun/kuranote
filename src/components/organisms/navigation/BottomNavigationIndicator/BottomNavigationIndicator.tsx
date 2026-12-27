"use client";

import PetsIcon from "@mui/icons-material/Pets";
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import { useLayoutEffect, useRef, useState } from "react";

import { designTokens } from "theme/theme";

const indicator = designTokens.motion.bottomNavigationIndicator;
const pawSize = 12;

const pawHop = keyframes`
  0% { transform: translateY(0) rotate(0deg); }
  45% { transform: translateY(-${indicator.hopHeight}px) rotate(-18deg); }
  80% { transform: translateY(1px) scale(1.2, 0.82); }
  100% { transform: translateY(0) scale(1); }
`;

type IndicatorBox = {
  height: number;
  left: number;
  top: number;
  width: number;
};

/**
 * 底部导航选中项下面的浅色底块与猫爪印（#1477）。
 * 放在导航按钮那一排里，按 aria-current="page" 的按钮定位；切换标签时底块弹性滑过去、猫爪沿弧线跳过去。
 * 从没有选中项的页面（记一笔等）回来时直接出现，不滑动。
 */
export function BottomNavigationIndicator({
  selectedHref,
}: {
  selectedHref: string | null;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<IndicatorBox | null>(null);
  const [lastHref, setLastHref] = useState(selectedHref);
  const [moving, setMoving] = useState(false);
  const [hopCount, setHopCount] = useState(0);
  if (lastHref !== selectedHref) {
    setLastHref(selectedHref);
    // 标签之间切换才滑动 / 跳；从没有选中项的页面回来时直接出现。
    const switched = lastHref !== null && selectedHref !== null;
    setMoving(switched);
    if (switched) setHopCount((count) => count + 1);
  }

  useLayoutEffect(() => {
    const row = ref.current?.parentElement;
    if (!row) return;

    function measure() {
      const target = row?.querySelector<HTMLElement>('[aria-current="page"]');
      setBox(
        target
          ? {
              height: target.offsetHeight,
              left: target.offsetLeft,
              top: target.offsetTop,
              width: target.offsetWidth,
            }
          : null,
      );
    }
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [selectedHref]);

  return (
    <Box
      aria-hidden="true"
      component="span"
      data-testid="bottom-navigation-indicator"
      ref={ref}
      sx={{ inset: 0, pointerEvents: "none", position: "absolute" }}
    >
      {box ? (
        <>
          <Box
            data-testid="bottom-navigation-indicator-pill"
            sx={{
              bgcolor: "var(--user-theme-bottom-nav-active-bg)",
              borderRadius: `${designTokens.radius.md}px`,
              height: box.height,
              left: 0,
              position: "absolute",
              top: 0,
              transform: `translate(${box.left}px, ${box.top}px)`,
              transition: moving
                ? `transform ${indicator.slide}ms ${indicator.spring}, width ${indicator.slide}ms ${indicator.spring}`
                : "none",
              width: box.width,
              "@media (prefers-reduced-motion: reduce)": { transition: "none" },
            }}
          />
          <Box
            sx={{
              left: 0,
              position: "absolute",
              top: 0,
              transform: `translate(${box.left + box.width / 2 - pawSize / 2}px, ${box.top + box.height - pawSize / 2}px)`,
              transition: moving
                ? `transform ${indicator.hop}ms ${indicator.hopEasing}`
                : "none",
              zIndex: 2,
              "@media (prefers-reduced-motion: reduce)": { transition: "none" },
            }}
          >
            <Box
              data-testid="bottom-navigation-indicator-paw"
              key={hopCount}
              sx={{
                animation:
                  hopCount > 0
                    ? `${pawHop} ${indicator.hop}ms ease-out`
                    : "none",
                color: "var(--user-theme-bottom-nav-active)",
                display: "flex",
                "@media (prefers-reduced-motion: reduce)": {
                  animation: "none",
                },
              }}
            >
              <PetsIcon sx={{ fontSize: pawSize }} />
            </Box>
          </Box>
        </>
      ) : null}
    </Box>
  );
}
