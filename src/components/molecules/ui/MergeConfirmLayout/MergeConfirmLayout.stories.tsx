import Avatar from "@mui/material/Avatar";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { MergeConfirmLayout } from "./MergeConfirmLayout";

function Demo() {
  const [value, setValue] = useState("lunch");
  return (
    <MergeConfirmLayout
      choiceTitle="合并后保留"
      choices={[
        { label: "午餐（餐饮）", value: "lunch" },
        { label: "外食（餐饮）", value: "eating-out" },
      ]}
      notes={[
        "「外食」的 12 笔记录会改到「午餐」，合计 70 笔",
        "合并后不能撤销",
      ]}
      onChoiceChange={setValue}
      source={{
        avatar: <Avatar>外</Avatar>,
        caption: "餐饮 · 12 笔",
        name: "外食",
      }}
      target={{
        avatar: <Avatar>午</Avatar>,
        caption: "餐饮 · 58 笔",
        name: "午餐",
      }}
      value={value}
    />
  );
}

const meta = {
  title: "Molecules/UI/MergeConfirmLayout",
  component: Demo,
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "合并确认（商家、小分类共用）" };
