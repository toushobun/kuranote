import { parseCardLastDigits } from "utils/cardLastDigits";
import {
  createWebsiteIconService,
  type WebsiteIcon,
  type WebsiteIconService,
} from "internal/shared/websiteIcon/websiteIconService";
import {
  createEntityAvatarService,
  resolveEntityAvatarIconUrl,
  type EntityAvatarService,
} from "internal/shared/entityAvatar/entityAvatarService";
import type { FetchedImage } from "internal/shared/websiteIcon/safeImageFetch";
import type { CurrentLedgerRole } from "internal/ledger";
import {
  accountBalanceAdjustmentSchema,
  accountWebsiteFieldsSchema,
  getAccountBalanceAdjustmentErrorCode,
} from "internal/account/schema";
import { canManageMasterData } from "internal/ledger";
import {
  accountErrorCodes,
  accountErrorMessages,
} from "internal/account/errors";
import type {
  AccountLedgerMember,
  AccountRepository,
  CreateAccountInput as RepositoryCreateAccountInput,
  UpdateAccountInput as RepositoryUpdateAccountInput,
} from "internal/account/repository/accountRepository";
import type { AccountSummary } from "internal/account/entity/accountSummary";
import {
  buildAccountFormHolderOptions,
  buildAccountsView,
  mergeLedgerDisplayNames,
} from "internal/account/service/read/accountsView";
import { buildTransactionAccountContext } from "internal/account/service/read/transactionContext";
import { buildSingleHolderAccountColorById } from "internal/account/util/accountHolderDisplayColors";
import {
  buildAccountHolderOptions,
  buildAccountsWithHolders,
  buildDisplayColorByUserId,
} from "internal/account/util/accountView";
import {
  requireActiveLedgerMemberRole,
  type LedgerAccessService,
  type LedgerPlaceholderMemberQueryService,
} from "internal/ledger";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { ThemeColorKey } from "theme/themeColorTokens";
import {
  accountTypes,
  type AccountType,
} from "internal/account/entity/accountType";
import { parseWebsiteUrl } from "utils/websiteIcons";

export type AccountsView = Awaited<ReturnType<typeof buildAccountsView>>;

export type GetAccountsViewInput = {
  includeArchived?: boolean;
  ledgerId: string;
  userId: string;
};

export type CreateAccountInput = Omit<
  RepositoryCreateAccountInput,
  "ledgerId" | "iconUrl"
> & {
  ledgerId: string;
  userId: string;
  previewIconUrl?: string;
};

export type UpdateAccountInput = Omit<
  RepositoryUpdateAccountInput,
  "iconUrl"
> & {
  previewIconUrl?: string;
  userId: string;
};

export type ArchiveAccountInput = {
  accountId: string;
  ledgerId: string;
  userId: string;
};

export type TransactionAccountContext = {
  accountColorById: Map<string, ThemeColorKey>;
  accounts: AccountSummary[];
  /** 账户的持有人 ID（成员 user_id 或占位 ID）；无持有人的账户不在其中。 */
  holderIdsByAccountId: Map<string, string[]>;
  showRecorder: boolean;
};

export type AccountHolderOption = {
  id: string;
  name: string;
};

/** 新增记账流程的账户候选：账户摘要 + 账户类型 + 持有人显示名与个性色（#943）。 */
export type AccountSummaryWithHolders = AccountSummary & {
  /** 只有一位成员持有人时为其个性色（与明细列表行相同），否则 null。 */
  color: ThemeColorKey | null;
  /** 占位持有人没有个性色，为 null。 */
  holders: { display_color: ThemeColorKey | null; display_name: string }[];
  type: AccountType;
};

/** Transaction 等其他模块只依赖此窄查询接口。 */
export interface AccountQueryService {
  getTransactionContext(input: {
    accountIds: string[];
    ledgerId: string;
    userId: string;
  }): Promise<TransactionAccountContext>;
  /** 交易筛选的持有人候选（含已归档账户的持有人），不含「未指定持有人」。 */
  listTransactionHolderOptions(input: {
    ledgerId: string;
    userId: string;
  }): Promise<AccountHolderOption[]>;
  listTransactionOptions(input: {
    ledgerId: string;
    userId: string;
  }): Promise<AccountSummary[]>;
  listTransactionOptionsWithHolders(input: {
    ledgerId: string;
    userId: string;
  }): Promise<AccountSummaryWithHolders[]>;
}

export interface AccountService extends AccountQueryService {
  fetchIcon(input: {
    ledgerId: string;
    userId: string;
    websiteUrl: string;
  }): Promise<WebsiteIcon>;
  /** 头像图片网址：下载原图交给浏览器压缩。 */
  downloadAvatarImage(input: {
    imageUrl: string;
    ledgerId: string;
    userId: string;
  }): Promise<FetchedImage>;
  /** 保存浏览器压缩好的头像图片，返回地址。 */
  uploadAvatarImage(input: {
    bytes: Uint8Array;
    contentType: string;
    ledgerId: string;
    userId: string;
  }): Promise<string>;
  archive(input: ArchiveAccountInput): Promise<void>;
  create(input: CreateAccountInput): Promise<{ accountId: string }>;
  getView(input: GetAccountsViewInput): Promise<AccountsView>;
  getCreateFormOptions(input: {
    ledgerId: string;
    userId: string;
  }): Promise<Pick<AccountsView, "holderOptions" | "placeholderHolderOptions">>;
  update(input: UpdateAccountInput): Promise<void>;
}

export type AccountServiceDependencies = {
  accountRepository: AccountRepository;
  ledgerAccessService: LedgerAccessService;
  /** 经 ledger 根入口的窄接口读取未认领占位，不直接访问占位表。 */
  ledgerPlaceholderMemberQueryService: LedgerPlaceholderMemberQueryService;
  now?: () => Date;
  websiteIconService?: Pick<WebsiteIconService, "fetchIcon">;
  entityAvatarService?: EntityAvatarService;
};

const accountTypeValues = new Set<AccountType>(accountTypes);

function requireValidCardLastDigits(values: string[] | undefined) {
  if (values === undefined) return undefined;
  const parsed = parseCardLastDigits(values);
  if (!parsed) {
    throw new ValidationError(
      accountErrorCodes.cardLastDigitsInvalid,
      accountErrorMessages[accountErrorCodes.cardLastDigitsInvalid],
    );
  }
  return parsed;
}

function normalizeName(name: string): string {
  const normalized = name.trim();
  if (!normalized) {
    throw new ValidationError(
      accountErrorCodes.nameRequired,
      accountErrorMessages[accountErrorCodes.nameRequired],
    );
  }
  return normalized;
}

function normalizeType(type: AccountType): AccountType {
  if (!accountTypeValues.has(type)) {
    throw new ValidationError(
      accountErrorCodes.typeInvalid,
      accountErrorMessages[accountErrorCodes.typeInvalid],
    );
  }
  return type;
}

function normalizeCurrency(currency: string): string {
  const normalized = currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalized)) {
    throw new ValidationError(
      accountErrorCodes.currencyInvalid,
      accountErrorMessages[accountErrorCodes.currencyInvalid],
    );
  }
  return normalized;
}

function normalizeHolderUserIds(holderUserIds: string[]): string[] {
  return [...new Set(holderUserIds.map((value) => value.trim()))].filter(
    Boolean,
  );
}

function normalizeInitialBalance(initialBalance: number): number {
  const scaled = initialBalance * 100;
  if (
    !Number.isFinite(initialBalance) ||
    Math.abs(scaled - Math.round(scaled)) > 1e-8
  ) {
    throw new ValidationError(
      accountErrorCodes.initialBalanceInvalid,
      accountErrorMessages[accountErrorCodes.initialBalanceInvalid],
    );
  }
  return initialBalance;
}

/**
 * Account 模块 UseCase。读取和写入均独立确认账本、成员资格与权限，
 * 不假设调用方一定经过 Router middleware 或当前账本页面边界。
 */
export function createAccountService({
  accountRepository,
  ledgerAccessService,
  ledgerPlaceholderMemberQueryService,
  websiteIconService = createWebsiteIconService(),
  entityAvatarService = createEntityAvatarService(),
  now = () => new Date(),
}: AccountServiceDependencies): AccountService {
  async function requireActiveMemberRole(
    ledgerId: string,
    userId: string,
  ): Promise<CurrentLedgerRole> {
    return requireActiveLedgerMemberRole(ledgerAccessService, {
      ledgerId,
      userId,
    });
  }

  /** 解析持有人显示名所需的成员 / 占位资料，名称与账户列表一致。 */
  async function loadHolderDisplayContext(
    ledgerId: string,
    userId: string,
    accounts: { id: string }[],
  ) {
    const [holders, displaySettings, placeholders] = await Promise.all([
      accountRepository.listHolders(
        ledgerId,
        accounts.map((account) => account.id),
      ),
      accountRepository.listDisplaySettings(ledgerId),
      ledgerPlaceholderMemberQueryService.listUnclaimed({ ledgerId, userId }),
    ]);
    const users = mergeLedgerDisplayNames(
      await accountRepository.listUsers([
        ...new Set(
          holders.flatMap((holder) =>
            holder.user_id === null ? [] : [holder.user_id],
          ),
        ),
      ]),
      displaySettings,
    );
    return {
      appUserById: new Map(users.map((user) => [user.id, user])),
      displaySettings,
      holders,
      placeholderById: new Map(
        placeholders.map((placeholder) => [placeholder.id, placeholder]),
      ),
    };
  }

  function requireManagement(role: CurrentLedgerRole): void {
    if (!canManageMasterData(role)) {
      throw new AuthorizationError(
        accountErrorCodes.permissionDenied,
        accountErrorMessages[accountErrorCodes.permissionDenied],
      );
    }
  }

  async function requireValidHolders(
    holderUserIds: string[],
    members: AccountLedgerMember[],
  ): Promise<string[]> {
    const normalized = normalizeHolderUserIds(holderUserIds);

    if (normalized.length > 1) {
      throw new ValidationError(
        accountErrorCodes.holderTooMany,
        accountErrorMessages[accountErrorCodes.holderTooMany],
      );
    }

    const activeMemberIds = new Set(members.map((member) => member.user_id));

    if (normalized.some((userId) => !activeMemberIds.has(userId))) {
      throw new ValidationError(
        accountErrorCodes.holderInvalid,
        accountErrorMessages[accountErrorCodes.holderInvalid],
      );
    }

    const users = await accountRepository.listUsers(normalized);
    const activeUserIds = new Set(
      users.filter((user) => user.status === "active").map((user) => user.id),
    );

    if (normalized.some((userId) => !activeUserIds.has(userId))) {
      throw new ValidationError(
        accountErrorCodes.holderInvalid,
        accountErrorMessages[accountErrorCodes.holderInvalid],
      );
    }

    return normalized;
  }

  /**
   * 三态持有人预检：真实成员与占位互斥；占位必须属于该账本且未认领。
   * 预检只改善反馈，RPC 持锁后仍会重新判断。
   */
  async function requireValidHolder(
    input: {
      holderPlaceholderId: string | null;
      holderUserIds: string[];
      ledgerId: string;
      userId: string;
    },
    members: AccountLedgerMember[],
  ): Promise<{ holderPlaceholderId: string | null; holderUserIds: string[] }> {
    const holderUserIds = await requireValidHolders(
      input.holderUserIds,
      members,
    );
    const holderPlaceholderId =
      input.holderPlaceholderId?.trim().toLowerCase() || null;

    if (!holderPlaceholderId) {
      return { holderPlaceholderId: null, holderUserIds };
    }
    if (holderUserIds.length > 0) {
      throw new ValidationError(
        accountErrorCodes.holderIdentityInvalid,
        accountErrorMessages[accountErrorCodes.holderIdentityInvalid],
      );
    }

    const placeholders =
      await ledgerPlaceholderMemberQueryService.listUnclaimed({
        ledgerId: input.ledgerId,
        userId: input.userId,
      });
    if (
      !placeholders.some(
        (placeholder) => placeholder.id.toLowerCase() === holderPlaceholderId,
      )
    ) {
      throw new ConflictError(
        accountErrorCodes.placeholderUnavailable,
        accountErrorMessages[accountErrorCodes.placeholderUnavailable],
      );
    }

    return { holderPlaceholderId, holderUserIds: [] };
  }

  /**
   * 网址与保存的头像：网址没写 https:// 时补上；预览里的头像只认本账本的图片、预设图标、
   * 本网址的网站图标（resolveEntityAvatarIconUrl）。
   * 没有头像、新增账户或改了网址却没点「获取图标」时，保存时自动获取网站图标
   * （失败则用文字图标，不影响保存），取到时保存实际取到图标的写法（能用时补 www.）。
   * 网址没变且预览里没有头像（例如点了「改用文字图标」）时不再获取。
   */
  async function normalizeWebsiteFields(
    input: { ledgerId: string; websiteUrl?: string; previewIconUrl?: string },
    currentWebsiteUrl?: string | null,
  ) {
    if (input.websiteUrl === undefined) return {};
    const result = accountWebsiteFieldsSchema.safeParse(input);
    if (!result.success) {
      const code = accountErrorCodes.websiteUrlInvalid;
      throw new ValidationError(code, accountErrorMessages[code]);
    }
    const websiteUrl = parseWebsiteUrl(input.websiteUrl) ?? "";
    const iconUrl = resolveEntityAvatarIconUrl({
      ledgerId: input.ledgerId,
      previewIconUrl: input.previewIconUrl,
      websiteUrl,
    });
    const shouldFetch =
      websiteUrl !== "" && iconUrl === null && websiteUrl !== currentWebsiteUrl;
    if (!shouldFetch) return { websiteUrl, iconUrl };

    const icon = await fetchIconOrNull(websiteUrl);
    return icon
      ? { websiteUrl: icon.websiteUrl, iconUrl: icon.url }
      : { websiteUrl, iconUrl: null };
  }

  async function fetchIconOrNull(websiteUrl: string) {
    try {
      return await websiteIconService.fetchIcon(websiteUrl);
    } catch {
      // 获取失败只是没有图标，账户照常保存；用户仍可在编辑页手动重新获取。
      return null;
    }
  }

  return {
    async fetchIcon({ ledgerId, userId, websiteUrl }) {
      requireManagement(await requireActiveMemberRole(ledgerId, userId));
      return websiteIconService.fetchIcon(websiteUrl);
    },

    async downloadAvatarImage({ imageUrl, ledgerId, userId }) {
      requireManagement(await requireActiveMemberRole(ledgerId, userId));
      return entityAvatarService.downloadImage(imageUrl);
    },

    async uploadAvatarImage({ bytes, contentType, ledgerId, userId }) {
      requireManagement(await requireActiveMemberRole(ledgerId, userId));
      return entityAvatarService.uploadImage({ bytes, contentType, ledgerId });
    },

    async archive({ accountId, ledgerId, userId }) {
      const role = await requireActiveMemberRole(ledgerId, userId);
      requireManagement(role);

      if (!(await accountRepository.findActiveAccount(ledgerId, accountId))) {
        throw new NotFoundError(
          accountErrorCodes.accountNotFound,
          accountErrorMessages[accountErrorCodes.accountNotFound],
        );
      }

      const archived = await accountRepository.archive({
        accountId,
        archivedAt: now().toISOString(),
        ledgerId,
        userId,
      });

      if (!archived) {
        throw new ConflictError(
          accountErrorCodes.archiveFailed,
          accountErrorMessages[accountErrorCodes.archiveFailed],
        );
      }
    },

    async create(input) {
      const role = await requireActiveMemberRole(input.ledgerId, input.userId);
      requireManagement(role);
      const members = await accountRepository.listActiveMembers(input.ledgerId);

      const accountId = await accountRepository.create({
        ...(await normalizeWebsiteFields(input)),
        cardLastDigits: requireValidCardLastDigits(input.cardLastDigits) ?? [],
        currency: normalizeCurrency(input.currency),
        ...(await requireValidHolder(input, members)),
        initialBalance: normalizeInitialBalance(input.initialBalance),
        ledgerId: input.ledgerId,
        name: normalizeName(input.name),
        type: normalizeType(input.type),
      });

      if (!accountId) {
        throw new ConflictError(
          accountErrorCodes.createFailed,
          accountErrorMessages[accountErrorCodes.createFailed],
        );
      }

      return { accountId };
    },

    async getTransactionContext({ accountIds, ledgerId, userId }) {
      await requireActiveMemberRole(ledgerId, userId);
      const uniqueAccountIds = [...new Set(accountIds)];
      const [accounts, members, holders, settings] = await Promise.all([
        accountRepository.findSummariesByIds(ledgerId, uniqueAccountIds),
        accountRepository.listActiveMembers(ledgerId),
        accountRepository.listHolders(ledgerId, uniqueAccountIds),
        accountRepository.listDisplaySettings(ledgerId),
      ]);
      return buildTransactionAccountContext({
        accounts,
        holders,
        members,
        settings,
      });
    },

    async listTransactionHolderOptions({ ledgerId, userId }) {
      await requireActiveMemberRole(ledgerId, userId);
      return buildAccountHolderOptions(
        await loadHolderDisplayContext(
          ledgerId,
          userId,
          await accountRepository.listAccounts(ledgerId, true),
        ),
      );
    },

    async listTransactionOptions({ ledgerId, userId }) {
      await requireActiveMemberRole(ledgerId, userId);
      return (await accountRepository.listAccounts(ledgerId)).map(
        ({ currency, icon_url, id, is_disabled, name }) => ({
          currency,
          icon_url,
          id,
          is_disabled,
          name,
        }),
      );
    },

    async listTransactionOptionsWithHolders({ ledgerId, userId }) {
      await requireActiveMemberRole(ledgerId, userId);
      const accounts = (await accountRepository.listAccounts(ledgerId)).map(
        ({
          card_last_digits,
          currency,
          icon_url,
          id,
          is_disabled,
          name,
          type,
        }) => ({
          card_last_digits,
          currency,
          icon_url,
          id,
          is_disabled,
          name,
          type,
        }),
      );
      const [{ displaySettings, ...holderContext }, members] =
        await Promise.all([
          loadHolderDisplayContext(ledgerId, userId, accounts),
          accountRepository.listActiveMembers(ledgerId),
        ]);
      // 账户名与明细列表行同一规则：只有一位成员持有人时取其个性色。
      const accountColorById = buildSingleHolderAccountColorById({
        activeMemberUserIds: new Set(members.map((member) => member.user_id)),
        holders: holderContext.holders,
        settings: displaySettings,
      });
      return buildAccountsWithHolders({
        accounts,
        displayColorByUserId: buildDisplayColorByUserId({
          members,
          settings: displaySettings,
        }),
        ...holderContext,
      }).map(({ holders, ...account }) => ({
        ...account,
        color: accountColorById.get(account.id) ?? null,
        holders: holders.map(({ display_color, display_name }) => ({
          display_color,
          display_name,
        })),
      }));
    },

    async getCreateFormOptions({ ledgerId, userId }) {
      const role = await requireActiveMemberRole(ledgerId, userId);
      requireManagement(role);

      const [members, displaySettings, placeholders] = await Promise.all([
        accountRepository.listActiveMembers(ledgerId),
        accountRepository.listDisplaySettings(ledgerId),
        ledgerPlaceholderMemberQueryService.listUnclaimed({ ledgerId, userId }),
      ]);
      const { holderOptions, placeholderHolderOptions } =
        buildAccountFormHolderOptions({
          displaySettings,
          members,
          placeholders,
          users: await accountRepository.listUsers(
            members.map(({ user_id }) => user_id),
          ),
        });

      return { holderOptions, placeholderHolderOptions };
    },

    async getView({ ledgerId, userId, includeArchived }) {
      const role = await requireActiveMemberRole(ledgerId, userId);
      const [
        ledger,
        members,
        accounts,
        accountIdsWithTransactions,
        displaySettings,
        placeholders,
      ] = await Promise.all([
        accountRepository.findActiveLedger(ledgerId),
        accountRepository.listActiveMembers(ledgerId),
        accountRepository.listAccounts(ledgerId, includeArchived),
        accountRepository.listAccountIdsWithTransactions(ledgerId),
        accountRepository.listDisplaySettings(ledgerId),
        ledgerPlaceholderMemberQueryService.listUnclaimed({
          ledgerId,
          userId,
        }),
      ]);

      if (!ledger) {
        throw new NotFoundError(
          accountErrorCodes.ledgerInvalid,
          accountErrorMessages[accountErrorCodes.ledgerInvalid],
        );
      }

      const holders = await accountRepository.listHolders(
        ledgerId,
        accounts.map((account) => account.id),
      );
      const userIds = [
        ...new Set([
          ...members.map((member) => member.user_id),
          // 占位 ID 永远不是 userId，不能拿来查询 app_user。
          ...holders.flatMap((holder) =>
            holder.user_id === null ? [] : [holder.user_id],
          ),
        ]),
      ];
      const users = await accountRepository.listUsers(userIds);

      const ledgerRates = await accountRepository.listLedgerRates(ledgerId);
      return buildAccountsView({
        ledgerRates,
        accountIdsWithTransactions,
        accounts,
        displaySettings,
        holders,
        ledger,
        members,
        placeholders,
        role,
        users,
      });
    },

    async update(input) {
      const role = await requireActiveMemberRole(input.ledgerId, input.userId);
      requireManagement(role);
      const adjustment = accountBalanceAdjustmentSchema.safeParse(input);
      if (!adjustment.success) {
        const code = getAccountBalanceAdjustmentErrorCode(adjustment.error);
        throw new ValidationError(code, accountErrorMessages[code]);
      }

      const current = await accountRepository.findActiveAccount(
        input.ledgerId,
        input.accountId,
      );
      if (!current) {
        throw new NotFoundError(
          accountErrorCodes.accountNotFound,
          accountErrorMessages[accountErrorCodes.accountNotFound],
        );
      }

      const members = await accountRepository.listActiveMembers(input.ledgerId);
      const updated = await accountRepository.update({
        ...adjustment.data,
        accountId: input.accountId,
        ...(await normalizeWebsiteFields(input, current.website_url)),
        ...(input.cardLastDigits !== undefined
          ? { cardLastDigits: requireValidCardLastDigits(input.cardLastDigits) }
          : {}),
        ...(input.isDisabled !== undefined
          ? { isDisabled: input.isDisabled }
          : {}),
        currency: normalizeCurrency(input.currency),
        ...(await requireValidHolder(input, members)),
        ledgerId: input.ledgerId,
        name: normalizeName(input.name),
        type: normalizeType(input.type),
      });

      if (!updated) {
        throw new ConflictError(
          accountErrorCodes.updateFailed,
          accountErrorMessages[accountErrorCodes.updateFailed],
        );
      }
    },
  };
}
