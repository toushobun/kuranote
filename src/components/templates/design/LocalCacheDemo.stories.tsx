import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Fade from "@mui/material/Fade";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useEffect, useRef, useState } from "react";

import DashboardLoadingPage from "../../../../app/(protected)/dashboard/loading";
import TransactionsLoadingPage from "../../../../app/(protected)/transactions/(index)/loading";
import {
  createDashboardRecentTransaction,
  createDashboardViewData,
} from "@/test/mocks/dashboard";
import { createLedgerSetupWizardLauncherStoryActions } from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardStoryUtils";
import { ConfirmDialogProvider } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import { DashboardTemplate } from "templates/dashboard/Dashboard";
import { TransactionsTemplate } from "templates/transactions/Transactions";
import transactionsMeta from "templates/transactions/Transactions.stories";
import type { DashboardViewData } from "types/dashboard";

// 本地缓存演示（临时，不合并）：对比「现在」与「先显示上次内容、后台刷新」。
type Mode = "now" | "cache";
type Tab = "dashboard" | "transactions";

const networkDelayMs = 1200;
const coldStartDelayMs = 2200;
const routerCacheMs = 30_000;

const baseRecent = [
  createDashboardRecentTransaction({
    id: "demo-1",
    merchant_name: "COOP",
    amount: "2380",
    note: null,
  }),
  createDashboardRecentTransaction({
    id: "demo-2",
    merchant_name: "咖啡店",
    amount: "580",
    note: null,
  }),
  createDashboardRecentTransaction({
    id: "demo-3",
    merchant_name: "便利店",
    amount: "398",
    note: null,
  }),
];

function buildDashboard(extra: number): DashboardViewData {
  const added = Array.from({ length: extra }, (_, index) =>
    createDashboardRecentTransaction({
      id: `demo-new-${index}`,
      merchant_name: "优衣库",
      amount: String(1990 + index * 1000),
      note: "对方刚记的",
      recorder_name: "对方",
      transaction_at: new Date().toISOString(),
    }),
  );
  return createDashboardViewData({
    recentTransactions: [...added, ...baseRecent],
  });
}

const setupWizardActions = createLedgerSetupWizardLauncherStoryActions();

type Shown =
  | { kind: "loading" }
  | { kind: "ready"; dashboard: DashboardViewData };
type CacheEntry = { at: number; dashboard: DashboardViewData };

type Placement = "pill" | "corner" | "bottom" | "band";

function RefreshingIndicator({
  placement,
  show,
}: {
  placement: Placement;
  show: boolean;
}) {
  const content = (
    <>
      <CircularProgress size={12} thickness={5} color="inherit" />
      <Typography variant="caption" sx={{ color: "inherit", fontWeight: 600 }}>
        获取最新信息
      </Typography>
    </>
  );
  const placementSx = {
    pill: {
      bgcolor: "background.paper",
      border: "1px solid var(--user-theme-card-border)",
      borderRadius: 999,
      boxShadow: "0 4px 14px rgba(0,0,0,0.12)",
      color: "text.primary",
      left: "50%",
      px: 1.6,
      py: 0.7,
      top: 12,
      transform: "translateX(-50%)",
    },
    corner: { color: "text.secondary", right: 14, top: 14 },
    bottom: {
      bottom: 64,
      color: "text.secondary",
      left: "50%",
      transform: "translateX(-50%)",
    },
    band: {
      backdropFilter: "blur(8px)",
      bgcolor: "rgba(255,248,238,0.85)",
      color: "primary.main",
      justifyContent: "center",
      left: 0,
      py: 0.5,
      right: 0,
      top: 0,
    },
  }[placement];
  return (
    <Fade in={show} timeout={{ enter: 150, exit: 0 }}>
      <Stack
        direction="row"
        role="status"
        spacing={0.6}
        sx={{
          alignItems: "center",
          position: "fixed",
          zIndex: 30,
          ...placementSx,
        }}
      >
        {content}
      </Stack>
    </Fade>
  );
}

function LocalCacheDemo({
  placement = "pill",
  preview = false,
}: {
  placement?: Placement;
  preview?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("cache");
  const [tab, setTab] = useState<Tab>("dashboard");
  const [shown, setShown] = useState<Shown>({
    kind: "ready",
    dashboard: buildDashboard(0),
  });
  const [refreshing, setRefreshing] = useState(preview);
  const serverExtra = useRef(0);
  // 「现在」：只在这次打开 App 的内存里留 30 秒；「本地缓存」：存在手机上，重开也在。
  const memoryCache = useRef(new Map<Tab, CacheEntry>());
  const localCache = useRef(new Map<Tab, CacheEntry>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => clearTimer(), []);
  useEffect(() => {
    const entry = { at: Date.now(), dashboard: buildDashboard(0) };
    memoryCache.current.set("dashboard", entry);
    localCache.current.set("dashboard", entry);
  }, []);

  function clearTimer() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setRefreshing(false);
  }

  function fetchFresh(target: Tab, delay: number) {
    clearTimer();
    timer.current = setTimeout(() => {
      const entry = {
        at: Date.now(),
        dashboard: buildDashboard(serverExtra.current),
      };
      memoryCache.current.set(target, entry);
      localCache.current.set(target, entry);
      setShown({ kind: "ready", dashboard: entry.dashboard });
      setRefreshing(false);
    }, delay);
  }

  function open(target: Tab, delay = networkDelayMs) {
    setTab(target);
    if (mode === "cache") {
      const cached = localCache.current.get(target);
      setShown(
        cached
          ? { kind: "ready", dashboard: cached.dashboard }
          : { kind: "loading" },
      );
      fetchFresh(target, delay);
      // 先显示上次内容时，顶部出现「获取最新信息」，读完就消失。
      if (cached) setRefreshing(true);
      return;
    }
    const cached = memoryCache.current.get(target);
    if (cached && Date.now() - cached.at < routerCacheMs) {
      clearTimer();
      setShown({ kind: "ready", dashboard: cached.dashboard });
      return;
    }
    setShown({ kind: "loading" });
    fetchFresh(target, delay);
  }

  function reopen() {
    memoryCache.current.clear();
    open(tab, coldStartDelayMs);
  }

  return (
    <Box sx={{ minHeight: "100vh", pb: "72px" }}>
      <Stack
        direction="row"
        sx={{
          display: preview ? "none" : "flex",
          alignItems: "center",
          bgcolor: "background.paper",
          borderBottom: "1px solid var(--user-theme-card-border)",
          flexWrap: "wrap",
          gap: 1,
          p: 1,
          position: "sticky",
          top: 0,
          zIndex: 20,
        }}
      >
        <ToggleButtonGroup
          exclusive
          size="small"
          value={mode}
          onChange={(_, value: Mode | null) => value && setMode(value)}
        >
          <ToggleButton value="now">现在</ToggleButton>
          <ToggleButton value="cache">本地缓存</ToggleButton>
        </ToggleButtonGroup>
        <Button size="small" variant="outlined" onClick={reopen}>
          重新打开 App
        </Button>
        <Button
          size="small"
          variant="outlined"
          onClick={() => {
            serverExtra.current += 1;
          }}
        >
          对方记了一笔
        </Button>
        <Typography
          variant="caption"
          color="textSecondary"
          sx={{ width: "100%" }}
        >
          读取按 1.2 秒算，重开 App 按 2.2
          秒算。点最下面的「首页」「明细」来回切换。
        </Typography>
      </Stack>

      <RefreshingIndicator placement={placement} show={refreshing} />

      <Box sx={{ px: 1, pt: 1 }}>
        {tab === "dashboard" ? (
          shown.kind === "loading" ? (
            <DashboardLoadingPage />
          ) : (
            <DashboardTemplate
              data={shown.dashboard}
              deleteTransactionsAction={
                transactionsMeta.args.deleteTransactionsAction
              }
              setupInProgress={null}
              setupWizardActions={setupWizardActions}
            />
          )
        ) : shown.kind === "loading" ? (
          <TransactionsLoadingPage />
        ) : (
          <TransactionsTemplate {...transactionsMeta.args} />
        )}
      </Box>

      <Stack
        direction="row"
        sx={{
          bgcolor: "background.paper",
          borderTop: "1px solid var(--user-theme-card-border)",
          bottom: 0,
          left: 0,
          pb: "env(safe-area-inset-bottom)",
          position: "fixed",
          right: 0,
          zIndex: 20,
        }}
      >
        {(["dashboard", "transactions"] as const).map((item) => (
          <Button
            key={item}
            fullWidth
            color={tab === item ? "primary" : "inherit"}
            sx={{
              borderRadius: 0,
              fontWeight: tab === item ? 800 : 500,
              py: 1.6,
            }}
            onClick={() => open(item)}
          >
            {item === "dashboard" ? "首页" : "明细"}
          </Button>
        ))}
      </Stack>
    </Box>
  );
}

const meta = {
  title: "Design/LocalCacheDemo",
  component: LocalCacheDemo,
  decorators: [
    (Story) => (
      <ConfirmDialogProvider>
        <Story />
      </ConfirmDialogProvider>
    ),
  ],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof LocalCacheDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Demo: Story = { name: "本地缓存演示" };
export const Pill: Story = { args: { placement: "pill", preview: true } };
export const Corner: Story = { args: { placement: "corner", preview: true } };
export const Bottom: Story = { args: { placement: "bottom", preview: true } };
export const Band: Story = { args: { placement: "band", preview: true } };
