/* 点击反馈方案演示（临时，不合并）：用真实页面组件模拟「点列表项 → 骨架 → 内容 / 返回」。 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent, ReactNode } from "react";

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
type Mode = "push" | "current";
type Anim = { type: "push" | "pop"; under: Entry; top: Entry } | null;

const DURATION = 360;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

const layerBaseSx = {
  position: "absolute",
  inset: 0,
  overflowY: "auto",
  overflowX: "hidden",
  bgcolor: "background.default",
  WebkitOverflowScrolling: "touch",
} as const;

const keyframesSx = {
  "@keyframes demoPushIn": {
    from: { transform: "translateX(100%)" },
    to: { transform: "translateX(0)" },
  },
  "@keyframes demoPushUnder": {
    from: { transform: "translateX(0)", filter: "brightness(1)" },
    to: { transform: "translateX(-30%)", filter: "brightness(0.9)" },
  },
  "@keyframes demoPopOut": {
    from: { transform: "translateX(0)" },
    to: { transform: "translateX(100%)" },
  },
  "@keyframes demoPopUnder": {
    from: { transform: "translateX(-30%)", filter: "brightness(0.9)" },
    to: { transform: "translateX(0)", filter: "brightness(1)" },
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
  const [mode, setMode] = useState<Mode>("push");
  const [delay, setDelay] = useState(900);
  const nextId = useRef(1);
  const [stack, setStack] = useState<Entry[]>([
    { id: 0, path: "/settings", loaded: true },
  ]);
  const [anim, setAnim] = useState<Anim>(null);
  const top = stack[stack.length - 1];

  const markLoaded = useCallback(
    (id: number) =>
      setStack((current) =>
        current.map((entry) =>
          entry.id === id ? { ...entry, loaded: true } : entry,
        ),
      ),
    [],
  );

  function startTab(path: string) {
    setAnim(null);
    setStack([{ id: nextId.current++, path, loaded: true }]);
  }

  function go(path: string) {
    if (anim || path === top.path) return;
    const previous = stack[stack.length - 2];
    if (previous && previous.path === path) {
      setStack(stack.slice(0, -1));
      if (mode === "push") {
        setAnim({ type: "pop", under: previous, top });
        window.setTimeout(() => setAnim(null), DURATION);
      }
      return;
    }
    const entry = { id: nextId.current++, path, loaded: false };
    setStack([...stack, entry]);
    if (mode === "push") {
      setAnim({ type: "push", under: top, top: entry });
      window.setTimeout(() => setAnim(null), DURATION);
    }
  }

  function handleClickCapture(event: MouseEvent<HTMLElement>) {
    const anchor = (event.target as HTMLElement).closest("a[href]");
    if (!anchor) return;
    event.preventDefault();
    event.stopPropagation();
    const url = new URL(anchor.getAttribute("href") ?? "/", "http://demo");
    go(url.pathname);
  }

  const latest = (entry: Entry) =>
    stack.find((item) => item.id === entry.id) ?? entry;

  let layers: ReactNode;
  if (anim) {
    const animated = anim.type === "push";
    layers = (
      <>
        <Box
          key={anim.under.id}
          sx={{
            ...layerBaseSx,
            animation: `${animated ? "demoPushUnder" : "demoPopUnder"} ${DURATION}ms ${EASE} both`,
          }}
        >
          <Page
            entry={latest(anim.under)}
            delay={delay}
            onLoaded={markLoaded}
          />
        </Box>
        <Box
          key={anim.top.id}
          sx={{
            ...layerBaseSx,
            boxShadow: "-8px 0 24px rgba(0,0,0,0.12)",
            animation: `${animated ? "demoPushIn" : "demoPopOut"} ${DURATION}ms ${EASE} both`,
          }}
        >
          <Page entry={latest(anim.top)} delay={delay} onLoaded={markLoaded} />
        </Box>
      </>
    );
  } else {
    layers = (
      <Box key={top.id} sx={layerBaseSx}>
        <Page entry={top} delay={delay} onLoaded={markLoaded} />
      </Box>
    );
  }

  return (
    <Stack sx={{ height: "100dvh", ...keyframesSx }}>
      <Stack
        spacing={0.75}
        sx={{
          px: 1.5,
          py: 1,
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
            value={mode}
            onChange={(_, value: Mode | null) => value && setMode(value)}
          >
            <ToggleButton value="push">推荐：推入切页</ToggleButton>
            <ToggleButton value="current">撤回后现状</ToggleButton>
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
        sx={{
          position: "relative",
          flex: 1,
          overflow: "hidden",
          width: "100%",
          maxWidth: 430,
          mx: "auto",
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
