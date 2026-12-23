import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { loadLedgerDeletionImpactWith } from "test/ledgerDeletion";
import { LedgerInvitePendingProvider } from "organisms/ledgers/LedgerInvitePendingContext/LedgerInvitePendingContext";
import { ConfirmDialogProvider } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";

import { LedgerSettingsTemplate } from "./LedgerSettings";

const meta = {
  title: "Templates/Ledgers/LedgerSettingsTemplate",
  component: LedgerSettingsTemplate,
  decorators: [
    (Story, { args }) => (
      <ConfirmDialogProvider>
        <LedgerInvitePendingProvider pendingInvites={args.pendingInvites}>
          <Story />
        </LedgerInvitePendingProvider>
      </ConfirmDialogProvider>
    ),
  ],
  args: {
    canEditLedger: true,
    currentUser: {
      displayColor: "amber",
      displayName: "DENG SONGWEN",
      userId: "00000000-0000-4000-8000-000000000031",
    },
    errorMessage: null,
    inviteAction: async () => ({}),
    ledger: {
      baseCurrency: "JPY",
      currentUserRole: "owner",
      id: "00000000-0000-4000-8000-000000000032",
      isCurrent: true,
      name: "家庭账本",
    },
    members: [
      {
        avatarUrl: null,
        displayColor: "amber",
        displayName: "DENG SONGWEN",
        email: "songwen@example.com",
        role: "owner",
        userId: "00000000-0000-4000-8000-000000000031",
      },
      {
        avatarUrl: null,
        displayColor: "sakura",
        displayName: "配偶",
        email: null,
        role: "member",
        userId: "00000000-0000-4000-8000-000000000034",
      },
    ],
    pendingInvites: [],
    placeholderMemberActions: {
      delete: async () => ({}),
      rename: async () => ({}),
    },
    placeholderMembers: [],
    saveResult: null,
    updateLedgerSettingsAction: async () => {},
  },
} satisfies Meta<typeof LedgerSettingsTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "账本设置页",
};

export const SpecialStatusEnabled: Story = {
  name: "已开启明细特殊状态",
  args: {
    ledger: {
      ...meta.args.ledger,
      transactionItemSpecialStatusEnabled: true,
    },
  },
};

export const MultiAccountPaymentHasRecords: Story = {
  name: "关闭多账户付款被拒绝（已有多账户记录）",
  args: {
    errorKey: "multi-account-payment-has-records",
    errorMessage:
      "账本内仍有使用多个账户的记录，请先把这些记录改为单个账户后再关闭该功能。",
    ledger: {
      baseCurrency: "JPY",
      currentUserRole: "owner",
      id: "00000000-0000-4000-8000-000000000032",
      isCurrent: true,
      multiAccountPaymentEnabled: true,
      name: "家庭账本",
    },
  },
};

const placeholderMembers = [
  { displayName: "奶奶", id: "00000000-0000-4000-8000-000000000061" },
  { displayName: "爷爷", id: "00000000-0000-4000-8000-000000000062" },
];

export const WithPlaceholderMembers: Story = {
  name: "含待邀请成员（一位已生成链接、一位未生成）",
  args: {
    pendingInvites: [
      {
        createdAt: "2026-09-01T09:30:00.000Z",
        id: "invite-bound",
        placeholderId: placeholderMembers[0].id,
        role: "member",
        token: "a".repeat(64),
      },
    ],
    placeholderMembers,
  },
};

export const WithPlaceholderMembersMobile: Story = {
  ...WithPlaceholderMembers,
  name: "含待邀请成员（移动端）",
  parameters: { viewport: { defaultViewport: "mobile2" } },
};

export const MemberReadonlyWithPlaceholders: Story = {
  name: "普通成员查看待邀请成员（只读）",
  args: {
    canEditLedger: false,
    ledger: {
      baseCurrency: "JPY",
      currentUserRole: "member",
      id: "00000000-0000-4000-8000-000000000032",
      isCurrent: true,
      name: "家庭账本",
    },
    placeholderMemberActions: null,
    placeholderMembers,
  },
};

export const MemberReadonly: Story = {
  name: "普通成员查看",
  args: {
    canEditLedger: false,
    placeholderMemberActions: null,
    ledger: {
      baseCurrency: "JPY",
      currentUserRole: "member",
      id: "00000000-0000-4000-8000-000000000032",
      isCurrent: true,
      name: "家庭账本",
    },
  },
};

export const DangerSection: Story = {
  name: "所有者·危险操作",
  args: {
    loadDeletionImpactAction: loadLedgerDeletionImpactWith(),
    deleteLedgerAction: async () => ({}),
  },
};
