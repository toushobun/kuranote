"use client";

import { keyframes } from "@emotion/react";
import Box from "@mui/material/Box";
import Portal from "@mui/material/Portal";
import Typography from "@mui/material/Typography";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { KuraIcon } from "atoms/icons/KuraIcon";
import { localeNativeNames, type AppLocale } from "i18n/locales";
import type { NavigationOrigin } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { prefersReducedMotion } from "utils/prefersReducedMotion";
import { appZIndex } from "theme/zIndex";

export const localeSwitchCurtainExpandMs = 380;
const expandMs = localeSwitchCurtainExpandMs;

const expand = keyframes`
  from { clip-path: circle(0 at var(--curtain-x) var(--curtain-y)); }
  to { clip-path: circle(150vmax at var(--curtain-x) var(--curtain-y)); }
`;

const pop = keyframes`
  0% { opacity: 0; transform: scale(0.85); }
  60% { opacity: 1; transform: scale(1.06); }
  100% { opacity: 1; transform: scale(1); }
`;

type CurtainState = { locale: AppLocale; origin: NavigationOrigin };

type LocaleSwitchCurtainProps = CurtainState & { onCovered: () => void };

/**
 * 切换语言的猫咪幕布（#1148）：从点的位置扩散出主题浅色圆盖住整屏，
 * 中间是猫咪和要切换到的语言名。盖满后整页换成新语言，新页面交叉淡入（见 switchPageLocale）。
 */
export function LocaleSwitchCurtain({
  locale,
  onCovered,
  origin,
}: LocaleSwitchCurtainProps) {
  const reduceMotion = prefersReducedMotion();

  // 用定时器而不是 animationend：页面在后台等情况下动画事件可能不来，卡住切换。
  useEffect(() => {
    const id = window.setTimeout(onCovered, reduceMotion ? 0 : expandMs);
    return () => window.clearTimeout(id);
  }, [onCovered, reduceMotion]);

  return (
    <Portal>
      <Box
        aria-hidden
        data-locale-switch-curtain=""
        style={
          {
            "--curtain-x": `${origin.x}px`,
            "--curtain-y": `${origin.y}px`,
          } as CSSProperties
        }
        sx={{
          alignContent: "center",
          animation: reduceMotion
            ? "none"
            : `${expand} ${expandMs}ms cubic-bezier(0.3, 0.7, 0.2, 1) both`,
          bgcolor: "var(--user-theme-accent-pale)",
          display: "grid",
          gap: 1.5,
          inset: 0,
          justifyItems: "center",
          position: "fixed",
          zIndex: appZIndex.localeSwitchCurtain,
        }}
      >
        <Box
          sx={{
            animation: reduceMotion
              ? "none"
              : `${pop} 320ms ease-out ${expandMs * 0.6}ms both`,
            display: "grid",
            gap: 1.5,
            justifyItems: "center",
          }}
        >
          <KuraIcon decorative name="profile" size={88} />
          <Typography
            component="span"
            lang={locale}
            sx={{ color: "text.primary", fontSize: 18, fontWeight: 700 }}
          >
            {localeNativeNames[locale]}
          </Typography>
        </Box>
      </Box>
    </Portal>
  );
}

/**
 * 打开幕布，返回「盖满整屏」时完成的 Promise；保存失败等情况用 close 收起。
 */
export function useLocaleSwitchCurtain() {
  const [state, setState] = useState<CurtainState | null>(null);
  const coveredRef = useRef<(() => void) | null>(null);

  const open = useCallback(
    (locale: AppLocale, origin: NavigationOrigin) =>
      new Promise<void>((resolve) => {
        coveredRef.current = resolve;
        setState({ locale, origin });
      }),
    [],
  );

  const close = useCallback(() => {
    coveredRef.current = null;
    setState(null);
  }, []);

  const handleCovered = useCallback(() => {
    coveredRef.current?.();
    coveredRef.current = null;
  }, []);

  const curtain = state ? (
    <LocaleSwitchCurtain {...state} onCovered={handleCovered} />
  ) : null;

  return { close, curtain, open };
}
