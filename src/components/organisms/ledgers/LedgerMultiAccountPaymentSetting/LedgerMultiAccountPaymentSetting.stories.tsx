import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { LedgerMultiAccountPaymentSetting } from "./LedgerMultiAccountPaymentSetting";

function InteractivePreview() {
  const [enabled, setEnabled] = useState(false);
  return (
    <LedgerMultiAccountPaymentSetting enabled={enabled} onChange={setEnabled} />
  );
}

const meta = {
  title: "Organisms/Ledgers/LedgerMultiAccountPaymentSetting",
  component: LedgerMultiAccountPaymentSetting,
  args: { enabled: true, onChange: () => undefined },
} satisfies Meta<typeof LedgerMultiAccountPaymentSetting>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  name: "可交互启停",
  render: () => <InteractivePreview />,
};

export const Enabled: Story = {
  name: "开启",
};

export const Disabled: Story = {
  name: "关闭",
  args: { enabled: false },
};

export const MemberReadonly: Story = {
  name: "普通成员只读",
  args: { canEdit: false },
};
