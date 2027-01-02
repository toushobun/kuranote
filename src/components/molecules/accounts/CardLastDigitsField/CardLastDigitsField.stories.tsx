import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { CardLastDigitsField } from "./CardLastDigitsField";

function CardLastDigitsFieldPreview({ initial }: { initial: string[] }) {
  const [values, setValues] = useState(initial);
  return (
    <CardLastDigitsField
      name="cardLastDigits"
      onChange={setValues}
      values={values}
    />
  );
}

const meta = {
  title: "Molecules/Accounts/CardLastDigitsField",
  component: CardLastDigitsFieldPreview,
  args: { initial: [] },
} satisfies Meta<typeof CardLastDigitsFieldPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { name: "未填写" };
export const Filled: Story = {
  name: "已填两个",
  args: { initial: ["6337", "1024"] },
};
