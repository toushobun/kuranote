import { translate } from "i18n/translate";
import {
  getFallbackThemeColorKey,
  getStableFallbackThemeColorKey,
  isThemeColorKey,
  type ThemeColorKey,
} from "theme/themeColorTokens";
import type {
  AccountHolderData,
  AccountHolderIdentity,
  AccountLedgerMember,
  AccountMemberDisplaySetting,
  AccountUser,
} from "internal/account/repository/accountRepository";
import type { AccountHolderRole } from "internal/account/entity/accountHolderRole";
import type { LedgerPlaceholderMemberSummary } from "internal/ledger";
import { compareDisplayText } from "utils/collections";

type AccountHolderViewBase = {
  display_name: string;
  id: string;
  role: AccountHolderRole;
  share_ratio: number | string | null;
};

/**
 * 持有人视图判别联合：kind 区分真实成员与占位。占位没有用户资料，
 * 不带邮箱与成员个性色（display_color 为 null），也不能用 ID 查询用户。
 */
type AccountHolderView =
  | (AccountHolderViewBase & {
      display_color: ThemeColorKey;
      email: string | null;
      kind: "member";
      placeholder_id: null;
      user_id: string;
    })
  | (AccountHolderViewBase & {
      display_color: null;
      email: null;
      kind: "placeholder";
      placeholder_id: string;
      user_id: null;
    });

type AccountView<T> = T & {
  holders: AccountHolderView[];
};

type AccountHolderOptionView = {
  display_color: ThemeColorKey;
  display_name: string;
  email: string | null;
  user_id: string;
};

export function buildAccountsWithHolders<T extends { id: string }>({
  accounts,
  appUserById,
  displayColorByUserId,
  holders,
  placeholderById,
}: {
  accounts: T[];
  appUserById: Map<string, AccountUser>;
  displayColorByUserId: Map<string, ThemeColorKey>;
  holders: AccountHolderData[];
  placeholderById: Map<string, LedgerPlaceholderMemberSummary>;
}): AccountView<T>[] {
  const holdersByAccountId = new Map<string, AccountHolderView[]>();

  for (const holder of holders) {
    const displayName = resolveAccountHolderDisplayName({
      appUserById,
      holder,
      placeholderById,
    });
    if (displayName === null) continue;

    const accountHolders = holdersByAccountId.get(holder.account_id) ?? [];

    if (holder.user_id === null) {
      accountHolders.push({
        display_color: null,
        display_name: displayName,
        email: null,
        id: holder.id,
        kind: "placeholder",
        placeholder_id: holder.placeholder_id,
        role: holder.role,
        share_ratio: holder.share_ratio,
        user_id: null,
      });
    } else {
      accountHolders.push({
        id: holder.id,
        kind: "member",
        placeholder_id: null,
        user_id: holder.user_id,
        display_name: displayName,
        email: appUserById.get(holder.user_id)?.email ?? null,
        display_color:
          displayColorByUserId.get(holder.user_id) ??
          getStableFallbackThemeColorKey(holder.user_id),
        role: holder.role,
        share_ratio: holder.share_ratio,
      });
    }

    holdersByAccountId.set(holder.account_id, accountHolders);
  }

  return accounts.map((account) => ({
    ...account,
    holders: holdersByAccountId.get(account.id) ?? [],
  }));
}

/**
 * 持有人显示名称：成员取账本内显示名（调用方已合并），占位取占位名称；
 * 成员资料读不到时返回 null（不显示该持有人）。
 */
function resolveAccountHolderDisplayName({
  appUserById,
  holder,
  placeholderById,
}: {
  appUserById: Map<string, AccountUser>;
  holder: AccountHolderIdentity;
  placeholderById: Map<string, LedgerPlaceholderMemberSummary>;
}): string | null {
  if (holder.user_id === null) {
    return (
      placeholderById.get(holder.placeholder_id)?.displayName ??
      // 占位摘要暂未读到（例如读取竞态）时仍按占位展示，而不是无持有人。
      translate("fallbackNames.unknownPlaceholderHolder")
    );
  }

  return appUserById.get(holder.user_id)?.display_name ?? null;
}

/** 持有人 ID：成员为 user_id，占位为 placeholder_id。交易统计按它区分持有人（#909）。 */
export function getAccountHolderId(holder: AccountHolderIdentity): string {
  return holder.user_id ?? holder.placeholder_id;
}

/** 交易筛选的持有人候选：账户上出现过的持有人去重，名称与账户列表一致，按名称排序。 */
export function buildAccountHolderOptions({
  appUserById,
  holders,
  placeholderById,
}: {
  appUserById: Map<string, AccountUser>;
  holders: AccountHolderData[];
  placeholderById: Map<string, LedgerPlaceholderMemberSummary>;
}): { id: string; name: string }[] {
  const nameById = new Map<string, string>();

  for (const holder of holders) {
    const name = resolveAccountHolderDisplayName({
      appUserById,
      holder,
      placeholderById,
    });
    if (name !== null) nameById.set(getAccountHolderId(holder), name);
  }

  return [...nameById]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => compareDisplayText(a.name, b.name));
}

export function buildHolderOptions({
  appUserById,
  displayColorByUserId,
  members,
}: {
  appUserById: Map<string, AccountUser>;
  displayColorByUserId: Map<string, ThemeColorKey>;
  members: AccountLedgerMember[];
}) {
  return members
    .map((member): AccountHolderOptionView | null => {
      const appUser = appUserById.get(member.user_id);

      if (!appUser || appUser.status !== "active") {
        return null;
      }

      return {
        user_id: member.user_id,
        // 新增 / 编辑账户的持有人选择与预览卡片按成员个性色显示。
        display_color:
          displayColorByUserId.get(member.user_id) ??
          getStableFallbackThemeColorKey(member.user_id),
        display_name: appUser.display_name,
        email: appUser.email,
      };
    })
    .filter((option): option is AccountHolderOptionView => option !== null)
    .sort((a, b) =>
      compareDisplayText(
        a.display_name || a.email || "",
        b.display_name || b.email || "",
      ),
    );
}

/** 占位候选：只列未认领占位，与成员候选分开表达。 */
export function buildPlaceholderHolderOptions(
  placeholders: LedgerPlaceholderMemberSummary[],
) {
  return placeholders
    .map((placeholder) => ({
      display_name: placeholder.displayName,
      placeholder_id: placeholder.id,
    }))
    .sort((a, b) => compareDisplayText(a.display_name, b.display_name));
}

export function buildDisplayColorByUserId({
  members,
  settings,
}: {
  members: AccountLedgerMember[];
  settings: AccountMemberDisplaySetting[];
}) {
  const displayColorByUserId = new Map<string, ThemeColorKey>();
  const sortedMembers = [...members].sort((a, b) => {
    const timeCompare = (a.joined_at ?? a.created_at).localeCompare(
      b.joined_at ?? b.created_at,
    );

    return timeCompare || a.user_id.localeCompare(b.user_id);
  });

  sortedMembers.forEach((member, index) => {
    displayColorByUserId.set(member.user_id, getFallbackThemeColorKey(index));
  });

  for (const setting of settings) {
    if (isThemeColorKey(setting.display_color)) {
      displayColorByUserId.set(setting.user_id, setting.display_color);
    }
  }

  return displayColorByUserId;
}
