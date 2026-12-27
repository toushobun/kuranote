import Stack from "@mui/material/Stack";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { KuraIcon, type KuraIconName } from "atoms/icons";
import { BottomNavButton } from "molecules/navigation/BottomNavButton";

import { BottomNavigationIndicator } from "./BottomNavigationIndicator";

const tabs: { href: string; icon: KuraIconName; label: string }[] = [
  { href: "/dashboard", icon: "home", label: "首页" },
  { href: "/transactions", icon: "transactions", label: "明细" },
  { href: "/statistics", icon: "statistics", label: "统计" },
  { href: "/settings", icon: "profile", label: "我的" },
];

/** 点标签切换选中项，看底块滑动与猫爪跳动。 */
function IndicatorDemo({ initialHref }: { initialHref: string | null }) {
  const [selectedHref, setSelectedHref] = useState(initialHref);
  return (
    <Stack
      component="nav"
      direction="row"
      sx={{
        alignItems: "center",
        bgcolor: "var(--user-theme-nav-bg)",
        justifyContent: "space-around",
        minHeight: 64,
        position: "relative",
        py: 0.75,
      }}
    >
      <BottomNavigationIndicator selectedHref={selectedHref} />
      {tabs.map((tab) => (
        <BottomNavButton
          href={tab.href}
          icon={<KuraIcon decorative name={tab.icon} size="sm" />}
          key={tab.href}
          label={tab.label}
          onClick={(event) => {
            event.preventDefault();
            setSelectedHref(tab.href);
          }}
          selected={tab.href === selectedHref}
        />
      ))}
    </Stack>
  );
}

const meta = {
  title: "Organisms/Navigation/BottomNavigationIndicator",
  component: IndicatorDemo,
  args: { initialHref: "/dashboard" },
} satisfies Meta<typeof IndicatorDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "点标签切换",
};

export const NoSelection: Story = {
  name: "没有选中项（记一笔等页面）",
  args: { initialHref: null },
};
