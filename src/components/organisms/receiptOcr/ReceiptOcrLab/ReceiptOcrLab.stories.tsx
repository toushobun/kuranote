import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReceiptOcrLab } from "./ReceiptOcrLab";

const meta = {
  title: "Organisms/ReceiptOcr/ReceiptOcrLab",
  component: ReceiptOcrLab,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ReceiptOcrLab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 真正在本机识别：iPhone 上打开此页即可拍小票试用。 */
export const LocalRecognition: Story = { name: "本地识别（实机试用）" };
