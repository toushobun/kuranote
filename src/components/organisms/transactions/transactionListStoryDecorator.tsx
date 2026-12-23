import type { Decorator } from "@storybook/nextjs-vite";

/**
 * 明细列表相关 Story：和真实明细 / 搜索页一样标记页面背景，
 * 让 globals.css 把画布换成明细页的浅色背景（不是其他页面的暖色渐变）。
 */
export const transactionListPageDecorator: Decorator = (Story) => (
  <div data-page-background="transactions">
    <Story />
  </div>
);
