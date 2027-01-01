import type {
  CurrentLedgerRole,
  LedgerCreateDefaults,
  LedgerDefaultRootCategory,
  LedgerDeletionImpact,
  LedgerPlaceholderMemberSummary,
  LedgerSetup,
  LedgerSetupTemplate,
} from "internal/ledger";
import type { LedgerCurrency } from "internal/ledger";
import {
  isLedgerInviteRole,
  ledgerInviteRoles,
  type LedgerInviteRole,
} from "internal/ledger";
import type { ThemeColorKey } from "theme/themeColorTokens";
import type { ActionState } from "types/actions";
import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

export const ledgerCurrencyOptions = [
  {
    get label() {
      return translate("ledgerTypes.ledgerCurrencyOptions.CNY.label");
    },
    value: "CNY",
  },
  {
    get label() {
      return translate("ledgerTypes.ledgerCurrencyOptions.JPY.label");
    },
    value: "JPY",
  },
  {
    get label() {
      return translate("ledgerTypes.ledgerCurrencyOptions.USD.label");
    },
    value: "USD",
  },
  {
    get label() {
      return translate("ledgerTypes.ledgerCurrencyOptions.EUR.label");
    },
    value: "EUR",
  },
  {
    get label() {
      return translate("ledgerTypes.ledgerCurrencyOptions.GBP.label");
    },
    value: "GBP",
  },
  {
    get label() {
      return translate("ledgerTypes.ledgerCurrencyOptions.KRW.label");
    },
    value: "KRW",
  },
  {
    get label() {
      return translate("ledgerTypes.ledgerCurrencyOptions.THB.label");
    },
    value: "THB",
  },
] as const satisfies readonly {
  label: string;
  value: LedgerCurrency;
}[];

export const ledgerMemberColorOptions = [
  "amber",
  "sakura",
  "lime",
  "jade",
  "sky",
  "lavender",
] as const satisfies readonly ThemeColorKey[];

export const ledgerRoleLabels: Record<CurrentLedgerRole, string> =
  translatedMessages({
    admin: "ledgerTypes.ledgerRoleLabels.admin",
    member: "ledgerTypes.ledgerRoleLabels.member",
    owner: "ledgerTypes.ledgerRoleLabels.owner",
    viewer: "ledgerTypes.ledgerRoleLabels.viewer",
  });

export const ledgerRoleOptions = [
  {
    get label() {
      return ledgerRoleLabels.owner;
    },
    value: "owner",
  },
  {
    get label() {
      return ledgerRoleLabels.admin;
    },
    value: "admin",
  },
  {
    get label() {
      return ledgerRoleLabels.member;
    },
    value: "member",
  },
  {
    get label() {
      return ledgerRoleLabels.viewer;
    },
    value: "viewer",
  },
] as const satisfies readonly {
  label: string;
  value: CurrentLedgerRole;
}[];

export type LedgerSettingsMember = {
  avatarUrl: string | null;
  displayColor: ThemeColorKey;
  displayName: string;
  email: string | null;
  role: CurrentLedgerRole;
  userId: string;
};

export type PendingLedgerInvite = {
  createdAt: string;
  id: string;
  /**
   * 绑定的待邀请成员 ID，合并展示只以此为准，不看显示名。#809 起新邀请必定绑定；
   * RPC 返回列仍可空，展示时找不到占位的邀请直接忽略。
   */
  placeholderId: string | null;
  role: LedgerInviteRole;
  token: string | null;
};

export type { LedgerDefaultRootCategory, LedgerPlaceholderMemberSummary };

export { isLedgerInviteRole, ledgerInviteRoles, type LedgerInviteRole };

export const ledgerInviteRoleLabels: Record<LedgerInviteRole, string> =
  translatedMessages({
    admin: "ledgerTypes.ledgerInviteRoleLabels.admin",
    member: "ledgerTypes.ledgerInviteRoleLabels.member",
    viewer: "ledgerTypes.ledgerInviteRoleLabels.viewer",
  });

export type CurrentLedgerActionState = ActionState;

export type LedgerDeletionImpactState = ActionState & {
  impact?: LedgerDeletionImpact;
};

export type LoadLedgerDeletionImpactAction = (
  ledgerId: string,
) => Promise<LedgerDeletionImpactState>;

export type CurrentLedgerStateAction = (
  previousState: CurrentLedgerActionState,
  formData: FormData,
) => Promise<CurrentLedgerActionState>;

/** 创建账本向导的进度：创建中账本与其生活地区对应的预设模板（无模板时为 null）。 */
export type LedgerSetupProgress = {
  setup: LedgerSetup;
  template: LedgerSetupTemplate | null;
};

/** 打开创建账本向导所需的数据。尚未创建账本时 progress 为 null。 */
export type LedgerSetupWizardView = LedgerCreateDefaults & {
  /** 完成创建时将自动创建的大分类（按排序），确认一览展示用。 */
  defaultRootCategories: LedgerDefaultRootCategory[];
  progress: LedgerSetupProgress | null;
};

export type LedgerSetupAbandonAction = (input: {
  ledgerId: string;
}) => Promise<ActionState>;

/** 向导各步骤调用的 Server Action。后续步骤在此追加。 */
export type LedgerSetupWizardActions = {
  abandonSetup: LedgerSetupAbandonAction;
  /** 保存并退出与完成创建统一走一次原子提交。 */
  persistSetup: LedgerSetupPersistAction;
  /** 第 6 步邀请成员（与账本设置页相同的邀请写入，成功后不跳转页面）。 */
  createInvite: LedgerInviteStateAction;
  /** 第 6 步读取新账本的待邀请成员与待接受邀请。 */
  loadInviteMembers: LedgerSetupInviteMembersLoadAction;
  /** 第 6 步待邀请成员的改名 / 删除（与账本设置页相同）。 */
  placeholderMemberActions: LedgerPlaceholderMemberActions;
};

/** 打开向导时读取向导数据的结果。 */
export type LedgerSetupWizardViewActionState = ActionState & {
  view?: LedgerSetupWizardView;
};

export type LedgerSetupWizardViewLoadAction =
  () => Promise<LedgerSetupWizardViewActionState>;

/** 打开向导的入口（首页 / 账本管理页）使用的 Server Action：打开时读取向导数据，再交给向导各步骤。 */
export type LedgerSetupWizardLauncherActions = {
  loadWizard: LedgerSetupWizardViewLoadAction;
  wizard: LedgerSetupWizardActions;
};

/** 首页「继续创建」卡片与账本管理页「创建中」条目显示的创建中账本摘要。 */
export type LedgerSetupInProgressSummary = Pick<
  LedgerSetup,
  "id" | "name" | "step"
>;

/** 客户端唯一草稿提交协议，保存退出与完成创建共用同一个事务入口。 */
export type PersistLedgerSetupInput = {
  setup: Pick<
    LedgerSetup,
    | "id"
    | "name"
    | "baseCurrency"
    | "displayColor"
    | "displayName"
    | "livingRegion"
    | "draft"
  >;
  expectedUpdatedAt: string | null;
  step: number;
  complete: boolean;
};

export type LedgerSetupPersistActionState = ActionState & {
  completed?: boolean;
  updatedAt?: string;
  refreshedTemplate?: {
    draft: LedgerSetup["draft"];
    template: LedgerSetupProgress["template"];
  };
};

export type LedgerSetupPersistAction = (
  input: PersistLedgerSetupInput,
) => Promise<LedgerSetupPersistActionState>;

/** 读取向导第 6 步「邀请成员」数据的输入。服务端重新校验账本 ID 与权限。 */
export type LoadLedgerSetupInviteMembersInput = {
  ledgerId: string;
};

/** 向导第 6 步展示的待邀请成员与待接受邀请（与账本设置页读取的数据相同）。 */
export type LedgerSetupInviteMembers = {
  pendingInvites: PendingLedgerInvite[];
  placeholderMembers: LedgerPlaceholderMemberSummary[];
};

export type LedgerSetupInviteMembersActionState = ActionState & {
  members?: LedgerSetupInviteMembers;
};

export type LedgerSetupInviteMembersLoadAction = (
  input: LoadLedgerSetupInviteMembersInput,
) => Promise<LedgerSetupInviteMembersActionState>;

export type LedgerInviteActionOperation = "create" | "invite" | "revoke";

/** 生成成功的邀请链接：只用于页面反馈（在哪一行展示新链接），绑定事实以列表为准。 */
export type CreatedLedgerInvite = {
  placeholderId: string;
  /** 与 fragment 相同，由页面按 isLedgerInviteRole 校验后使用。 */
  role: string;
  token: string;
};

export type LedgerInviteActionState = ActionState & {
  /**
   * 不跳转页面的邀请 Action（创建账本向导）生成链接成功时返回；
   * 账本设置页的 Action 成功后跳转并通过 fragment 传递，不使用此字段。
   */
  createdInvite?: CreatedLedgerInvite;
  operation?: LedgerInviteActionOperation;
};

export type LedgerInviteStateAction = (
  previousState: LedgerInviteActionState,
  formData: FormData,
) => Promise<LedgerInviteActionState>;

export type LedgerPlaceholderMemberActionOperation = "delete" | "rename";

export type LedgerPlaceholderMemberActionState = ActionState & {
  operation?: LedgerPlaceholderMemberActionOperation;
};

export type LedgerPlaceholderMemberStateAction = (
  previousState: LedgerPlaceholderMemberActionState,
  formData: FormData,
) => Promise<LedgerPlaceholderMemberActionState>;

export type LedgerPlaceholderMemberActions = Record<
  LedgerPlaceholderMemberActionOperation,
  LedgerPlaceholderMemberStateAction
>;

export type LedgerSettingsActionState = ActionState;

export type LedgerSettingsStateAction = (
  previousState: LedgerSettingsActionState,
  formData: FormData,
) => Promise<LedgerSettingsActionState>;

export type LedgerSettingsView = {
  canEditLedger: boolean;
  currentUser: {
    displayColor: ThemeColorKey;
    displayName: string;
    userId: string;
  };
  ledger: {
    baseCurrency: string;
    currentUserRole: CurrentLedgerRole;
    id: string;
    isCurrent: boolean;
    name: string;
    transactionItemSpecialStatusEnabled?: boolean;
    multiAccountPaymentEnabled?: boolean;
  };
  members: LedgerSettingsMember[];
  pendingInvites: PendingLedgerInvite[];
  placeholderMembers: LedgerPlaceholderMemberSummary[];
};
