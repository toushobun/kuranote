/* 点击反馈方案演示（临时，不合并）：用真实页面组件模拟「点列表项 → 骨架 → 内容 / 返回」。 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent, ReactNode } from "react";

import { TransactionMonthList } from "organisms/transactions/TransactionMonthList/TransactionMonthList";
import TransactionMonthListStories from "organisms/transactions/TransactionMonthList/TransactionMonthList.stories";
import { AccountEditTemplate } from "templates/accounts/AccountEdit";
import AccountEditStories from "templates/accounts/AccountEdit.stories";
import { AccountsTemplate } from "templates/accounts/Accounts";
import AccountsStories from "templates/accounts/Accounts.stories";
import { SettingsTemplate } from "templates/settings/Settings";

import AccountEditLoading from "../../../../app/(protected)/accounts/[accountId]/edit/loading";
import AccountsLoading from "../../../../app/(protected)/accounts/(index)/loading";
import CategoriesLoading from "../../../../app/(protected)/categories/loading";
import LedgersLoading from "../../../../app/(protected)/ledgers/(index)/loading";
import MerchantsLoading from "../../../../app/(protected)/merchants/(index)/loading";
import DataLoading from "../../../../app/(protected)/settings/data/(index)/loading";
import SettingsLoading from "../../../../app/(protected)/settings/(index)/loading";
import PreferencesLoading from "../../../../app/(protected)/settings/preferences/loading";
import ProfileLoading from "../../../../app/(protected)/settings/profile/loading";
import TransactionEditLoading from "../../../../app/(protected)/transactions/[transactionRecordId]/edit/loading";
import TransactionsLoading from "../../../../app/(protected)/transactions/(index)/loading";

type Screen = { skeleton: ReactNode; content?: ReactNode };

function resolveScreen(pathname: string): Screen {
  if (pathname === "/settings")
    return {
      skeleton: <SettingsLoading />,
      content: <SettingsTemplate currentLedgerName="家庭账本" />,
    };
  if (pathname === "/transactions")
    return {
      skeleton: <TransactionsLoading />,
      content: (
        <Box sx={{ p: 1 }}>
          <TransactionMonthList {...TransactionMonthListStories.args} />
        </Box>
      ),
    };
  if (pathname.startsWith("/transactions/"))
    return { skeleton: <TransactionEditLoading /> };
  if (pathname === "/accounts")
    return {
      skeleton: <AccountsLoading />,
      content: <AccountsTemplate {...AccountsStories.args} />,
    };
  if (pathname.startsWith("/accounts/"))
    return {
      skeleton: <AccountEditLoading />,
      content: <AccountEditTemplate {...AccountEditStories.args} />,
    };
  if (pathname.startsWith("/ledgers")) return { skeleton: <LedgersLoading /> };
  if (pathname.startsWith("/categories"))
    return { skeleton: <CategoriesLoading /> };
  if (pathname.startsWith("/merchants"))
    return { skeleton: <MerchantsLoading /> };
  if (pathname.startsWith("/settings/profile"))
    return { skeleton: <ProfileLoading /> };
  if (pathname.startsWith("/settings/preferences"))
    return { skeleton: <PreferencesLoading /> };
  return { skeleton: <DataLoading /> };
}

type Entry = { id: number; path: string; loaded: boolean };
type Mode = "dimFade" | "dimPush" | "push" | "fadeThrough" | "current";
type Anim = { kind: "push" | "pop" | "fade"; under: Entry; top: Entry } | null;

const modes: { value: Mode; label: string }[] = [
  { value: "dimFade", label: "A 按下变淡＋淡入" },
  { value: "fadeThrough", label: "B 淡出再淡入" },
  { value: "dimPush", label: "C 按下变淡＋推入" },
  { value: "push", label: "D 推入（上一版）" },
  { value: "current", label: "现状" },
];

const PUSH_MS = 300;
const FADE_OUT_MS = 90;
const FADE_IN_MS = 210;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const PRESS_MOVE = 8;

const layerBaseSx = {
  position: "absolute",
  inset: 0,
  overflowY: "auto",
  overflowX: "hidden",
  bgcolor: "background.default",
  WebkitOverflowScrolling: "touch",
  // 模拟 AppShell 手机端 Container 的左右 16px 内边距。
  px: 2,
  pt: 1,
} as const;

// 推入 / 淡出淡入时由外层负责动画，关掉骨架自带的 0.2 秒淡入，避免两层动画叠在一起。
const noInnerFadeSx = { "& > div:first-of-type": { animation: "none" } };

const keyframesSx = {
  "@keyframes demoPushIn": {
    from: { transform: "translateX(100%)" },
    to: { transform: "translateX(0)" },
  },
  "@keyframes demoPushUnder": {
    from: { transform: "translateX(0)" },
    to: { transform: "translateX(-25%)" },
  },
  "@keyframes demoPopOut": {
    from: { transform: "translateX(0)" },
    to: { transform: "translateX(100%)" },
  },
  "@keyframes demoPopUnder": {
    from: { transform: "translateX(-25%)" },
    to: { transform: "translateX(0)" },
  },
  "@keyframes demoFadeOut": {
    from: { opacity: 1 },
    to: { opacity: 0 },
  },
  "@keyframes demoFadeIn": {
    from: { opacity: 0, transform: "translateY(8px)" },
    to: { opacity: 1, transform: "translateY(0)" },
  },
} as const;

function Page({
  entry,
  delay,
  onLoaded,
}: {
  entry: Entry;
  delay: number;
  onLoaded: (id: number) => void;
}) {
  const screen = resolveScreen(entry.path);
  useEffect(() => {
    if (entry.loaded) return;
    const timer = window.setTimeout(() => onLoaded(entry.id), delay);
    return () => window.clearTimeout(timer);
  }, [entry, delay, onLoaded]);
  if (entry.loaded && screen.content) return <>{screen.content}</>;
  return <>{screen.skeleton}</>;
}

function TapFeedbackDemo() {
  const [mode, setMode] = useState<Mode>("dimFade");
  const [delay, setDelay] = useState(900);
  const nextId = useRef(1);
  const pressStart = useRef<{ x: number; y: number } | null>(null);
  const [stack, setStack] = useState<Entry[]>([
    { id: 0, path: "/settings", loaded: true },
  ]);
  const [anim, setAnim] = useState<Anim>(null);
  const top = stack[stack.length - 1];
  const dims = mode === "dimFade" || mode === "dimPush";
  const pushes = mode === "push" || mode === "dimPush";

  const markLoaded = useCallback(
    (id: number) =>
      setStack((current) =>
        current.map((entry) =>
          entry.id === id ? { ...entry, loaded: true } : entry,
        ),
      ),
    [],
  );

  function clearPressed() {
    pressStart.current = null;
    document
      .querySelectorAll("[data-demo-pressed]")
      .forEach((element) => element.removeAttribute("data-demo-pressed"));
  }

  function startTab(path: string) {
    setAnim(null);
    setStack([{ id: nextId.current++, path, loaded: true }]);
  }

  function animate(next: Anim) {
    setAnim(next);
    const duration = next?.kind === "fade" ? FADE_OUT_MS + FADE_IN_MS : PUSH_MS;
    window.setTimeout(() => setAnim(null), duration);
  }

  function go(path: string) {
    if (anim || path === top.path) return;
    const previous = stack[stack.length - 2];
    if (previous && previous.path === path) {
      setStack(stack.slice(0, -1));
      if (pushes) animate({ kind: "pop", under: previous, top });
      else if (mode === "fadeThrough")
        animate({ kind: "fade", under: top, top: previous });
      return;
    }
    const entry = { id: nextId.current++, path, loaded: false };
    setStack([...stack, entry]);
    if (pushes) animate({ kind: "push", under: top, top: entry });
    else if (mode === "fadeThrough")
      animate({ kind: "fade", under: top, top: entry });
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if (!dims) return;
    const anchor = (event.target as HTMLElement).closest("a[href]");
    if (!anchor) return;
    pressStart.current = { x: event.clientX, y: event.clientY };
    anchor.setAttribute("data-demo-pressed", "");
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const start = pressStart.current;
    if (!start) return;
    if (
      Math.hypot(event.clientX - start.x, event.clientY - start.y) > PRESS_MOVE
    )
      clearPressed();
  }

  function handleClickCapture(event: MouseEvent<HTMLElement>) {
    const anchor = (event.target as HTMLElement).closest("a[href]");
    if (!anchor) return;
    event.preventDefault();
    event.stopPropagation();
    const url = new URL(anchor.getAttribute("href") ?? "/", "http://demo");
    go(url.pathname);
    // 推入时被点的那一项随旧页一起滑走后再恢复；淡入方案旧页立刻被替换。
    window.setTimeout(clearPressed, pushes ? PUSH_MS : 0);
  }

  const latest = (entry: Entry) =>
    stack.find((item) => item.id === entry.id) ?? entry;

  function layer(entry: Entry, sx: object) {
    return (
      <Box key={entry.id} sx={{ ...layerBaseSx, ...sx }}>
        <Page entry={latest(entry)} delay={delay} onLoaded={markLoaded} />
      </Box>
    );
  }

  let layers: ReactNode;
  if (anim?.kind === "push" || anim?.kind === "pop") {
    const push = anim.kind === "push";
    layers = (
      <>
        {layer(anim.under, {
          animation: `${push ? "demoPushUnder" : "demoPopUnder"} ${PUSH_MS}ms ${EASE} both`,
        })}
        {layer(anim.top, {
          ...noInnerFadeSx,
          boxShadow: "-6px 0 18px rgba(0,0,0,0.08)",
          animation: `${push ? "demoPushIn" : "demoPopOut"} ${PUSH_MS}ms ${EASE} both`,
        })}
      </>
    );
  } else if (anim?.kind === "fade") {
    layers = (
      <>
        {layer(anim.under, {
          animation: `demoFadeOut ${FADE_OUT_MS}ms ease-in both`,
        })}
        {layer(anim.top, {
          ...noInnerFadeSx,
          animation: `demoFadeIn ${FADE_IN_MS}ms ease-out ${FADE_OUT_MS}ms both`,
        })}
      </>
    );
  } else {
    layers = layer(
      top,
      mode === "current" || mode === "dimFade" ? {} : noInnerFadeSx,
    );
  }

  return (
    <Stack sx={{ height: "100dvh", ...keyframesSx }}>
      <Stack
        spacing={0.75}
        sx={{
          px: 1.5,
          // 在 App 内置浏览器里顶部可能被工具栏 / 刘海盖住，留出安全区。
          pt: "max(48px, calc(env(safe-area-inset-top) + 12px))",
          pb: 1,
          position: "relative",
          zIndex: 10,
          touchAction: "manipulation",
          borderBottom: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Typography sx={{ fontSize: 12, fontWeight: 700, minWidth: 40 }}>
            方案
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            sx={{ flexWrap: "wrap" }}
            value={mode}
            onChange={(_, value: Mode | null) => value && setMode(value)}
          >
            {modes.map((item) => (
              <ToggleButton key={item.value} value={item.value}>
                {item.label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Typography sx={{ fontSize: 12, fontWeight: 700, minWidth: 40 }}>
            起始页
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={stack[0].path}
            onChange={(_, value: string | null) => value && startTab(value)}
          >
            <ToggleButton value="/settings">我的</ToggleButton>
            <ToggleButton value="/transactions">明细</ToggleButton>
            <ToggleButton value="/accounts">账户</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Typography sx={{ fontSize: 12, fontWeight: 700, minWidth: 40 }}>
            网速
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={delay}
            onChange={(_, value: number | null) => value && setDelay(value)}
          >
            <ToggleButton value={300}>快 0.3 秒</ToggleButton>
            <ToggleButton value={900}>一般 0.9 秒</ToggleButton>
            <ToggleButton value={2500}>慢 2.5 秒</ToggleButton>
          </ToggleButtonGroup>
          <Button
            disabled={stack.length < 2}
            size="small"
            onClick={() => {
              const previous = stack[stack.length - 2];
              if (previous) go(previous.path);
            }}
          >
            ‹ 返回
          </Button>
        </Stack>
      </Stack>
      <Box
        onClickCapture={handleClickCapture}
        onPointerCancel={clearPressed}
        onPointerDownCapture={handlePointerDown}
        onPointerMoveCapture={handlePointerMove}
        sx={{
          position: "relative",
          flex: 1,
          overflow: "hidden",
          width: "100%",
          maxWidth: 430,
          mx: "auto",
          "& a[data-demo-pressed]": { opacity: 0.45 },
          "@media (prefers-reduced-motion: reduce)": {
            "& > *": { animation: "none !important" },
          },
        }}
      >
        {layers}
      </Box>
    </Stack>
  );
}

const meta = {
  title: "Design/TapFeedbackDemo",
  component: TapFeedbackDemo,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof TapFeedbackDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Demo: Story = { name: "点击反馈演示" };
