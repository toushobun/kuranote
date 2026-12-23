import LanguageOutlinedIcon from "@mui/icons-material/LanguageOutlined";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CurrencyYenRoundedIcon from "@mui/icons-material/CurrencyYenRounded";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import {
  SettingsEntryButton,
  SettingsEntryGroupCard,
  SettingsExpandableEntry,
  SettingsSwitchEntry,
  SettingsValueEntry,
} from "./SettingsEntryList";

const meta = {
  title: "Organisms/Settings/SettingsEntryList",
  component: SettingsEntryGroupCard,
  args: {
    children: null,
    label: "设置项",
  },
} satisfies Meta<typeof SettingsEntryGroupCard>;

export default meta;
type Story = StoryObj<typeof meta>;

function SettingsEntryListPreview() {
  const [expanded, setExpanded] = useState(true);

  return (
    <SettingsEntryGroupCard label="设置项">
      <SettingsEntryButton
        href="/ledgers"
        icon={MenuBookOutlinedIcon}
        isLast={false}
        label="账本管理"
        trailing="家庭账本"
      />
      <SettingsExpandableEntry
        expanded={expanded}
        icon={PaletteOutlinedIcon}
        isLast={false}
        label="主题换装"
        onToggle={() => setExpanded((current) => !current)}
      >
        <Typography variant="body2">展开后的面板内容</Typography>
      </SettingsExpandableEntry>
      <SettingsEntryButton
        icon={LanguageOutlinedIcon}
        isLast={false}
        label="语言设置"
        trailing="简体中文"
      />
      <SettingsEntryButton
        icon={LogoutRoundedIcon}
        isLast
        label="退出登录"
        tone="danger"
      />
    </SettingsEntryGroupCard>
  );
}

export const Default: Story = {
  name: "设置入口列表 / 链接、展开、准备中、危险操作",
  render: () => <SettingsEntryListPreview />,
};

function SettingsValueAndSwitchPreview() {
  const [specialStatus, setSpecialStatus] = useState(true);

  return (
    <Stack spacing={1.25}>
      <SettingsEntryGroupCard label="基础信息">
        <SettingsValueEntry
          icon={CurrencyYenRoundedIcon}
          isLast
          label="默认货币"
          value="JPY 日元"
        />
      </SettingsEntryGroupCard>
      <SettingsEntryGroupCard label="记账功能" showLabel>
        <SettingsSwitchEntry
          checked={specialStatus}
          description="可标记待报销的支出"
          icon={ReceiptLongOutlinedIcon}
          isLast={false}
          label="明细特殊状态"
          onChange={setSpecialStatus}
        />
        <SettingsSwitchEntry
          checked={false}
          icon={PaymentsOutlinedIcon}
          isLast={false}
          label="多账户付款"
          onChange={() => {}}
          pending
        />
        <SettingsEntryButton
          icon={AddRoundedIcon}
          isLast
          label="邀请成员"
          tone="action"
        />
      </SettingsEntryGroupCard>
    </Stack>
  );
}

export const ValueSwitchAndAction: Story = {
  name: "只读值、开关（含处理中）、新增入口、小标题",
  render: () => <SettingsValueAndSwitchPreview />,
};
