import type { StorybookConfig } from "@storybook/nextjs-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
  addons: [],
  // 实验用（不合并）：手机数据库测速页随 Storybook 预览一起发布到 /speed-test/。
  staticDirs: [{ from: "../speed-test", to: "/speed-test" }],
  framework: "@storybook/nextjs-vite",
};
export default config;
