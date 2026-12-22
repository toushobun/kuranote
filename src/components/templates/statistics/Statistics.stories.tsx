import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { CSSProperties } from "react";
import { expect, userEvent, within } from "storybook/test";

import {
  emptyStatisticsViewFixture,
  statisticsViewFixture,
} from "test/statisticsView";
import { getUserThemeCssVariables } from "theme/userThemeCssVariables";
import type { UserThemeKey } from "theme/userThemeTokens";

import { StatisticsTemplate } from "./Statistics";

const meta = {
  title: "Templates/Statistics/StatisticsTemplate",
  component: StatisticsTemplate,
  args: statisticsViewFixture,
} satisfies Meta<typeof StatisticsTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

function themeStory(name: string, initialThemeKey: UserThemeKey): Story {
  return {
    decorators: [
      (Story) => (
        <div style={getUserThemeCssVariables(initialThemeKey) as CSSProperties}>
          <Story />
        </div>
      ),
    ],
    name,
    parameters: { userTheme: { initialThemeKey } },
  };
}

export const Default: Story = {
  name: "统计页面（支出）",
};

export const Income: Story = {
  name: "切换到收入",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "收入" }));
    await expect(
      canvas.getByRole("heading", { name: "本月收入" }),
    ).toBeInTheDocument();
  },
};

export const MerchantRanking: Story = {
  name: "排行切换到商家",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "商家" }));
    await expect(canvas.getByText("业务超市")).toBeInTheDocument();
  },
};

export const ForeignCurrencyRateMissing: Story = {
  name: "含外币交易：部分缺少汇率",
  args: {
    summary: { ...statisticsViewFixture.summary, missingRateCount: 2 },
  },
};

export const Empty: Story = {
  name: "无统计数据",
  args: emptyStatisticsViewFixture,
};

export const LavenderDream = themeStory("薰衣草梦境", "lavenderDream");
export const EmeraldMorning = themeStory("翡翠晨露", "emeraldMorning");
export const SakuraStory = themeStory("粉樱物语", "sakuraStory");
export const DeepSeaStarlight = themeStory("深海星光", "deepSeaStarlight");
export const FlameRed = themeStory("烈焰赤红", "flameRed");
