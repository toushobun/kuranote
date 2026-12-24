import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SettingsApiTokensTemplate } from "./SettingsApiTokens";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const tripLedgerId = "00000000-0000-4000-8000-000000000033";
const base = {
  canWrite: true,
  createdAt: "2026-12-24T00:00:00.000Z",
  expiresAt: null,
  lastUsedAt: null,
  ledgerId,
  revokedAt: null,
  tokenPrefix: "kn_Q2x8f",
};

const tokens = [
  {
    ...base,
    id: "00000000-0000-4000-8000-000000000701",
    lastUsedAt: "2026-12-24T06:30:00.000Z",
    name: "GPT 记账",
  },
  {
    ...base,
    canWrite: false,
    expiresAt: "2027-12-24T00:00:00.000Z",
    id: "00000000-0000-4000-8000-000000000702",
    ledgerId: tripLedgerId,
    name: "统计查询",
    tokenPrefix: "kn_7hTzc",
  },
  {
    ...base,
    id: "00000000-0000-4000-8000-000000000703",
    name: "旧令牌",
    revokedAt: "2026-12-20T00:00:00.000Z",
    tokenPrefix: "kn_b0Ldy",
  },
];

const meta = {
  title: "Templates/Settings/SettingsApiTokens",
  component: SettingsApiTokensTemplate,
  args: {
    createAction: async (input) => ({
      token: {
        ...base,
        ...input,
        id: "00000000-0000-4000-8000-000000000799",
        token: "kn_Q2x8fVb3Lw9mN0pRsT4uYc6eHkA1zXjD7gFqWiE5oS2",
        tokenPrefix: "kn_Q2x8f",
      },
    }),
    revokeAction: async () => ({ success: "ok" }),
    view: {
      currentLedgerId: ledgerId,
      ledgers: [
        { id: ledgerId, name: "家庭账本" },
        { id: tripLedgerId, name: "旅行" },
      ],
      tokens,
    },
  },
} satisfies Meta<typeof SettingsApiTokensTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithTokens: Story = { name: "有令牌" };

export const Empty: Story = {
  name: "还没有令牌",
  args: {
    view: {
      currentLedgerId: ledgerId,
      ledgers: [{ id: ledgerId, name: "家庭账本" }],
      tokens: [],
    },
  },
};
