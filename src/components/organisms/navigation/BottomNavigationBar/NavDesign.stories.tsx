// 设计图用临时 Story（底部导航改版方案），不合并。
import Box from "@mui/material/Box";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import { createDashboardViewData } from "@/test/mocks/dashboard";
import { KuraIcon, type KuraIconName } from "atoms/icons";
import { createLedgerSetupWizardLauncherStoryActions } from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardStoryUtils";
import { DashboardTemplate } from "templates/dashboard/Dashboard";
import { getUserThemeCssVariables } from "theme/userThemeCssVariables";
import type { UserThemeKey } from "theme/userThemeTokens";

import { BottomNavigationBar } from "./BottomNavigationBar";

type Variant = "A" | "B" | "C" | "D" | "E" | "F";
const tabs: { icon: KuraIconName; label: string }[] = [
  { icon: "home", label: "首页" },
  { icon: "transactions", label: "明细" },
  { icon: "statistics", label: "统计" },
  { icon: "profile", label: "我的" },
];
const spring = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const active = "var(--user-theme-bottom-nav-active)";
const inactive = "var(--user-theme-bottom-nav-inactive)";
const pale = "var(--user-theme-bottom-nav-active-bg)";

const barSx = {
  backdropFilter: "blur(20px)",
  bgcolor: "var(--user-theme-nav-bg)",
  borderTop: "1px solid var(--user-theme-nav-border)",
  bottom: 0,
  boxShadow: "0 -8px 24px var(--user-theme-fab-shadow)",
  left: 0,
  position: "fixed",
  right: 0,
  WebkitBackdropFilter: "blur(20px)",
  zIndex: 10,
} as const;

const islandSx = {
  backdropFilter: "blur(18px) saturate(1.4)",
  bgcolor: "color-mix(in srgb, var(--user-theme-nav-bg) 78%, transparent)",
  border: "1px solid var(--user-theme-nav-border)",
  borderRadius: 999,
  boxShadow: "0 10px 28px var(--user-theme-fab-shadow)",
  WebkitBackdropFilter: "blur(18px) saturate(1.4)",
} as const;

function Mascot({ size = 84, width = 64 }: { size?: number; width?: number }) {
  return (
    <Box sx={{ flexShrink: 0, height: 56, position: "relative", width }}>
      <KuraIcon
        decorative
        name="quickRecord"
        size={size}
        sx={{ bottom: 2, left: "50%", position: "absolute", transform: "translateX(-50%)" }}
      />
    </Box>
  );
}

/** 一排 4 个标签 + 中间记账按钮的通用骨架；slot 位置固定方便算滑块位置。 */
function TabRow({
  selected,
  onSelect,
  renderTab,
  overlay,
  mascot = <Mascot />,
  height = 64,
}: {
  selected: number;
  onSelect: (index: number) => void;
  renderTab: (index: number, isSelected: boolean) => ReactNode;
  overlay?: ReactNode;
  mascot?: ReactNode;
  height?: number;
}) {
  const cell = (index: number) => (
    <Box
      component="button"
      key={index}
      onClick={() => onSelect(index)}
      sx={{
        alignItems: "center",
        background: "none",
        border: 0,
        cursor: "pointer",
        display: "flex",
        flex: 1,
        flexDirection: "column",
        height,
        justifyContent: "center",
        p: 0,
        position: "relative",
        zIndex: 1,
      }}
    >
      {renderTab(index, index === selected)}
    </Box>
  );
  return (
    <Box sx={{ alignItems: "center", display: "flex", position: "relative" }}>
      {overlay}
      {cell(0)}
      {cell(1)}
      {mascot}
      {cell(2)}
      {cell(3)}
    </Box>
  );
}

/** 第 index 个标签中心在一排里的位置（中间记账按钮宽 64px）。 */
function slotCenter(index: number, mascotWidth = 64) {
  const side = index < 2 ? index : index - 2;
  const half = `((100% - ${mascotWidth}px) / 4)`;
  const base = index < 2 ? "0px" : `(${half} * 2 + ${mascotWidth}px)`;
  return `calc(${base} + ${half} * ${side} + ${half} / 2)`;
}

function Label({ children, on }: { children: ReactNode; on: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        color: on ? active : inactive,
        fontSize: 13,
        fontWeight: on ? 700 : 500,
        lineHeight: 1.4,
        transition: "color 200ms",
      }}
    >
      {children}
    </Box>
  );
}

// B 滑动底块：选中底色在标签间弹性滑过去，图标放大一下。
function SlidingPill({ selected, onSelect }: NavProps) {
  return (
    <Box sx={barSx}>
      <TabRow
        onSelect={onSelect}
        overlay={
          <Box
            sx={{
              bgcolor: pale,
              borderRadius: "16px",
              height: 52,
              left: slotCenter(selected),
              position: "absolute",
              top: 6,
              transform: "translateX(-50%)",
              transition: `left 480ms ${spring}`,
              width: 62,
            }}
          />
        }
        renderTab={(index, on) => (
          <>
            <Box
              sx={{
                transform: on ? "translateY(-2px) scale(1.15)" : "none",
                transition: `transform 420ms ${spring}`,
              }}
            >
              <KuraIcon decorative name={tabs[index].icon} size="sm" />
            </Box>
            <Label on={on}>{tabs[index].label}</Label>
          </>
        )}
        selected={selected}
      />
    </Box>
  );
}

// C 伸缩标签：悬浮胶囊，只有选中项展开成「图标 + 文字」主题色胶囊。
function ExpandingTab({ selected, onSelect }: NavProps) {
  return (
    <Box sx={{ bottom: 14, left: 12, position: "fixed", right: 12, zIndex: 10, ...islandSx }}>
      <Box sx={{ alignItems: "center", display: "flex", height: 60, justifyContent: "space-around", px: 1 }}>
        {tabs.map((tab, index) => {
          const on = index === selected;
          const node = (
            <Box
              component="button"
              key={tab.label}
              onClick={() => onSelect(index)}
              sx={{
                alignItems: "center",
                bgcolor: on ? active : "transparent",
                border: 0,
                borderRadius: 999,
                boxShadow: on ? "0 6px 14px var(--user-theme-fab-shadow)" : "none",
                cursor: "pointer",
                display: "flex",
                gap: on ? 0.75 : 0,
                height: 44,
                justifyContent: "center",
                px: on ? 1.5 : 1,
                transition: `all 420ms ${spring}`,
              }}
            >
              <Box sx={{ bgcolor: on ? "rgba(255,255,255,0.92)" : "transparent", borderRadius: 999, display: "flex", p: on ? 0.25 : 0, transition: "all 300ms" }}>
                <KuraIcon decorative name={tab.icon} size={26} />
              </Box>
              <Box
                component="span"
                sx={{
                  color: "#fff",
                  fontSize: 14,
                  fontWeight: 700,
                  maxWidth: on ? 48 : 0,
                  opacity: on ? 1 : 0,
                  overflow: "hidden",
                  transition: `max-width 420ms ${spring}, opacity 250ms`,
                  whiteSpace: "nowrap",
                }}
              >
                {tab.label}
              </Box>
            </Box>
          );
          return index === 2 ? [<Mascot key="m" size={78} width={58} />, node] : node;
        })}
      </Box>
    </Box>
  );
}

function Paw({ color }: { color: string }) {
  return (
    <svg aria-hidden height="14" viewBox="0 0 24 24" width="14">
      <g fill={color}>
        <ellipse cx="12" cy="16" rx="5.2" ry="4.4" />
        <ellipse cx="5" cy="10" rx="2.3" ry="2.9" />
        <ellipse cx="9.3" cy="5.6" rx="2.3" ry="2.9" />
        <ellipse cx="14.7" cy="5.6" rx="2.3" ry="2.9" />
        <ellipse cx="19" cy="10" rx="2.3" ry="2.9" />
      </g>
    </svg>
  );
}

// D 猫爪落点：选中项下方一枚猫爪印，切换时跳一个弧线落到新标签下。
function PawHop({ selected, onSelect }: NavProps) {
  return (
    <Box sx={barSx}>
      <TabRow
        height={70}
        onSelect={onSelect}
        overlay={
          <Box
            sx={{
              bottom: 2,
              left: slotCenter(selected),
              position: "absolute",
              transform: "translateX(-50%)",
              transition: "left 460ms cubic-bezier(0.45, 0, 0.25, 1)",
              zIndex: 2,
            }}
          >
            <Box
              key={selected}
              sx={{
                animation: "pawHop 460ms ease-out",
                display: "flex",
                "@keyframes pawHop": {
                  "0%": { transform: "translateY(0) rotate(0)" },
                  "45%": { transform: "translateY(-16px) rotate(-18deg)" },
                  "80%": { transform: "translateY(1px) scale(1.25, 0.8)" },
                  "100%": { transform: "translateY(0) scale(1)" },
                },
              }}
            >
              <Paw color="var(--user-theme-bottom-nav-active)" />
            </Box>
          </Box>
        }
        renderTab={(index, on) => (
          <Box sx={{ alignItems: "center", display: "flex", flexDirection: "column", mt: -1 }}>
            <KuraIcon decorative name={tabs[index].icon} size="sm" />
            <Label on={on}>{tabs[index].label}</Label>
          </Box>
        )}
        selected={selected}
      />
    </Box>
  );
}

// E 双岛悬浮：左右两个磨砂小岛，中间猫咪单独站着；岛内选中圆块滑动。
function TwinIslands({ selected, onSelect }: NavProps) {
  const island = (indexes: number[]) => {
    const local = indexes.indexOf(selected);
    return (
      <Box sx={{ flex: 1, position: "relative", ...islandSx, display: "flex", height: 62, p: "5px" }}>
        {local >= 0 ? (
          <Box
            sx={{
              bgcolor: pale,
              borderRadius: 999,
              boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--user-theme-bottom-nav-active) 25%, transparent)",
              height: 52,
              left: local === 0 ? "5px" : "50%",
              position: "absolute",
              top: 5,
              transition: `left 460ms ${spring}`,
              width: "calc(50% - 5px)",
            }}
          />
        ) : null}
        {indexes.map((index) => {
          const on = index === selected;
          return (
            <Box
              component="button"
              key={index}
              onClick={() => onSelect(index)}
              sx={{ alignItems: "center", background: "none", border: 0, cursor: "pointer", display: "flex", flex: 1, flexDirection: "column", justifyContent: "center", position: "relative", zIndex: 1 }}
            >
              <Box sx={{ transform: on ? "scale(1.1)" : "none", transition: `transform 400ms ${spring}` }}>
                <KuraIcon decorative name={tabs[index].icon} size={26} />
              </Box>
              <Label on={on}>{tabs[index].label}</Label>
            </Box>
          );
        })}
      </Box>
    );
  };
  return (
    <Box sx={{ alignItems: "center", bottom: 14, display: "flex", gap: 1, left: 10, position: "fixed", right: 10, zIndex: 10 }}>
      {island([0, 1])}
      <Mascot size={92} width={72} />
      {island([2, 3])}
    </Box>
  );
}

// F 聚光追踪：顶边一道主题色短线，向下洒一束柔光照亮选中项，跟着滑。
function Spotlight({ selected, onSelect }: NavProps) {
  return (
    <Box sx={barSx}>
      <TabRow
        onSelect={onSelect}
        overlay={
          <Box
            sx={{
              height: "100%",
              left: slotCenter(selected),
              pointerEvents: "none",
              position: "absolute",
              top: 0,
              transform: "translateX(-50%)",
              transition: "left 420ms cubic-bezier(0.3, 0.9, 0.3, 1)",
              width: 76,
            }}
          >
            <Box sx={{ bgcolor: active, borderRadius: "0 0 4px 4px", height: 3, mx: "auto", width: 28 }} />
            <Box
              sx={{
                background: "linear-gradient(to bottom, color-mix(in srgb, var(--user-theme-bottom-nav-active) 32%, transparent), transparent 85%)",
                clipPath: "polygon(32% 0, 68% 0, 100% 100%, 0 100%)",
                height: "calc(100% - 3px)",
              }}
            />
          </Box>
        }
        renderTab={(index, on) => (
          <>
            <Box sx={{ filter: on ? "none" : "saturate(0.55) opacity(0.75)", transition: "filter 300ms" }}>
              <KuraIcon decorative name={tabs[index].icon} size="sm" />
            </Box>
            <Label on={on}>{tabs[index].label}</Label>
          </>
        )}
        selected={selected}
      />
    </Box>
  );
}

type NavProps = { selected: number; onSelect: (index: number) => void };
const variants: Record<Exclude<Variant, "A">, (props: NavProps) => ReactNode> = {
  B: SlidingPill,
  C: ExpandingTab,
  D: PawHop,
  E: TwinIslands,
  F: Spotlight,
};

const dashboardData = createDashboardViewData();
const actions = createLedgerSetupWizardLauncherStoryActions();

function Demo({ variant, themeKey }: { variant: Variant; themeKey: UserThemeKey }) {
  const [selected, setSelected] = useState(0);
  const Nav = variant === "A" ? null : variants[variant];
  return (
    <div data-user-theme={themeKey} style={getUserThemeCssVariables(themeKey) as CSSProperties}>
      <DashboardTemplate data={dashboardData} setupInProgress={null} setupWizardActions={actions} />
      {Nav ? <Nav onSelect={setSelected} selected={selected} /> : <BottomNavigationBar />}
    </div>
  );
}

const meta = {
  title: "Design/NavDesign",
  component: Demo,
  parameters: { layout: "fullscreen", nextjs: { appDirectory: true, navigation: { pathname: "/dashboard" } } },
  args: { themeKey: "amberWarmth" as UserThemeKey, variant: "A" as Variant },
} satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};
