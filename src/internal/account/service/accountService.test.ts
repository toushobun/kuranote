// @vitest-environment node

import type { CurrentLedgerRole } from "internal/ledger";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ConflictError } from "internal/shared/errors/appError";
import {
  accountErrorCodes,
  accountErrorMessages,
} from "internal/account/errors";
import type { AccountRepository } from "internal/account/repository/accountRepository";
import { createAccountService } from "internal/account/service/accountService";
import type { WebsiteIcon } from "internal/shared/websiteIcon/websiteIconService";
import type {
  LedgerAccessService,
  LedgerPlaceholderMemberQueryService,
} from "internal/ledger";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const holderUserId = "00000000-0000-4000-8000-000000000041";
const accountId = "00000000-0000-4000-8000-000000000045";
const placeholderId = "00000000-0000-4000-8000-000000000061";

const cashAccountRow = {
  created_at: "2026-07-01T00:00:00.000Z",
  currency: "JPY",
  current_balance: "1000",
  id: accountId,
  is_archived: false,
  card_last_digits: [],
  is_disabled: false,
  website_url: null,
  icon_url: null,
  initial_balance: "1000",
  name: "现金",
  sort_order: 0,
  type: "cash" as const,
};

function createPlaceholderQueryService(
  placeholders = [{ displayName: "奶奶", id: placeholderId }],
): LedgerPlaceholderMemberQueryService {
  return { listUnclaimed: vi.fn().mockResolvedValue(placeholders) };
}

function createRepository(): AccountRepository {
  return {
    archive: vi.fn().mockResolvedValue(true),
    create: vi.fn().mockResolvedValue(accountId),
    findActiveLedger: vi.fn().mockResolvedValue({
      baseCurrency: "JPY",
      id: ledgerId,
    }),
    findSummariesByIds: vi.fn().mockResolvedValue([]),
    findActiveAccount: vi
      .fn()
      .mockResolvedValue({ icon_url: null, website_url: null }),
    listAccounts: vi.fn().mockResolvedValue([]),
    listLedgerRates: vi.fn().mockResolvedValue(new Map()),
    listAccountIdsWithTransactions: vi.fn().mockResolvedValue([]),
    listActiveMembers: vi.fn().mockResolvedValue([
      {
        created_at: "2026-07-01T00:00:00.000Z",
        joined_at: null,
        role: "owner",
        user_id: userId,
      },
      {
        created_at: "2026-07-02T00:00:00.000Z",
        joined_at: null,
        role: "member",
        user_id: holderUserId,
      },
    ]),
    listDisplaySettings: vi.fn().mockResolvedValue([]),
    listHolders: vi.fn().mockResolvedValue([]),
    listUsers: vi.fn().mockImplementation(async (userIds: string[]) =>
      userIds.map((id) => ({
        display_name: id === userId ? "淞文" : "成员",
        email: `${id}@example.com`,
        id,
        status: "active",
      })),
    ),
    update: vi.fn().mockResolvedValue(true),
  };
}

function createLedgerAccessService(
  role: CurrentLedgerRole | null = "owner",
): LedgerAccessService {
  return {
    getActiveMemberRole: vi.fn().mockResolvedValue(role),
  };
}

function createInput() {
  return {
    currency: " jpy ",
    holderPlaceholderId: null as string | null,
    holderUserIds: [holderUserId, holderUserId],
    initialBalance: 1000,
    ledgerId,
    name: " 现金 ",
    type: "cash" as const,
    userId,
  };
}

function createService(
  repository: AccountRepository,
  ledgerAccessService = createLedgerAccessService(),
  ledgerPlaceholderMemberQueryService = createPlaceholderQueryService(),
  websiteIconService = createWebsiteIconServiceMock(),
) {
  return createAccountService({
    accountRepository: repository,
    ledgerAccessService,
    ledgerPlaceholderMemberQueryService,
    websiteIconService,
  });
}

function createWebsiteIconServiceMock(
  fetchIcon: (websiteUrl: string) => Promise<WebsiteIcon> = () =>
    Promise.reject(new Error("测试中不访问网络")),
) {
  return { fetchIcon: vi.fn(fetchIcon) };
}

describe("AccountService", () => {
  const websiteUrl = "https://example.com/path";
  const previewIconUrl =
    "https://project.supabase.co/storage/v1/object/public/website-icons/example.com";

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("创建账户时只保存属于当前网址的图标", async () => {
    const repository = createRepository();
    await createService(repository).create({
      ...createInput(),
      websiteUrl,
      previewIconUrl,
    });
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ websiteUrl, iconUrl: previewIconUrl }),
    );
  });

  it.each([
    ["旧网址图标", previewIconUrl],
    ["任意图片地址", "https://example.net/photo.png"],
    ["清除图标", ""],
  ])("网址没变时丢弃%s，不自动获取", async (_label, candidate) => {
    const repository = createRepository();
    vi.mocked(repository.findActiveAccount).mockResolvedValue({
      icon_url: null,
      website_url: "https://example.net",
    });
    const iconService = createWebsiteIconServiceMock();
    await createService(repository, undefined, undefined, iconService).update({
      ...createInput(),
      accountId,
      websiteUrl: "https://example.net",
      previewIconUrl: candidate,
    });
    expect(iconService.fetchIcon).not.toHaveBeenCalled();
    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        websiteUrl: "https://example.net",
        iconUrl: null,
      }),
    );
  });

  it("新增账户填了网址但没点获取图标时，保存时自动获取", async () => {
    const repository = createRepository();
    const iconService = createWebsiteIconServiceMock(async (url) => ({
      url: previewIconUrl,
      websiteUrl: url,
    }));
    await createService(repository, undefined, undefined, iconService).create({
      ...createInput(),
      websiteUrl,
      previewIconUrl: "",
    });
    expect(iconService.fetchIcon).toHaveBeenCalledWith(websiteUrl);
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ websiteUrl, iconUrl: previewIconUrl }),
    );
  });

  it("编辑时改了网址但没点获取图标，保存时按新网址自动获取", async () => {
    const repository = createRepository();
    vi.mocked(repository.findActiveAccount).mockResolvedValue({
      icon_url: null,
      website_url: "https://example.net",
    });
    const iconService = createWebsiteIconServiceMock(async (url) => ({
      url: previewIconUrl,
      websiteUrl: url,
    }));
    await createService(repository, undefined, undefined, iconService).update({
      ...createInput(),
      accountId,
      websiteUrl,
      // 旧网址的图标不属于新网址，不沿用。
      previewIconUrl:
        "https://project.supabase.co/storage/v1/object/public/website-icons/example.net",
    });
    expect(iconService.fetchIcon).toHaveBeenCalledWith(websiteUrl);
    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({ websiteUrl, iconUrl: previewIconUrl }),
    );
  });

  it("保存时自动获取图标失败也照常保存，使用文字图标", async () => {
    const repository = createRepository();
    await createService(repository).update({
      ...createInput(),
      accountId,
      websiteUrl,
      previewIconUrl: "",
    });
    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({ websiteUrl, iconUrl: null }),
    );
  });

  it("预览里已有本网址图标时直接沿用，不重复获取", async () => {
    const repository = createRepository();
    const iconService = createWebsiteIconServiceMock();
    await createService(repository, undefined, undefined, iconService).update({
      ...createInput(),
      accountId,
      websiteUrl,
      previewIconUrl,
    });
    expect(iconService.fetchIcon).not.toHaveBeenCalled();
    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({ websiteUrl, iconUrl: previewIconUrl }),
    );
  });

  it.each([
    ["预设图标", "kura:bank"],
    [
      "本账本的图片",
      `https://project.supabase.co/storage/v1/object/public/entity-avatars/${ledgerId}/0f8fad5b-d9cb-469f-a165-70867728950e.webp`,
    ],
  ])("没填网址也保存%s，不获取网站图标", async (_label, candidate) => {
    const repository = createRepository();
    const iconService = createWebsiteIconServiceMock();
    await createService(repository, undefined, undefined, iconService).create({
      ...createInput(),
      websiteUrl: "",
      previewIconUrl: candidate,
    });
    expect(iconService.fetchIcon).not.toHaveBeenCalled();
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ websiteUrl: "", iconUrl: candidate }),
    );
  });

  it.each([
    [
      "别的账本的图片",
      "https://project.supabase.co/storage/v1/object/public/entity-avatars/other-ledger/0f8fad5b-d9cb-469f-a165-70867728950e.webp",
    ],
    ["不在清单里的预设图标", "kura:not-an-icon"],
  ])("不保存%s", async (_label, candidate) => {
    const repository = createRepository();
    await createService(repository).create({
      ...createInput(),
      websiteUrl: "",
      previewIconUrl: candidate,
    });
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ iconUrl: null }),
    );
  });

  it("改了网址时预设图标保留，不自动获取网站图标", async () => {
    const repository = createRepository();
    vi.mocked(repository.findActiveAccount).mockResolvedValue({
      icon_url: "kura:bank",
      website_url: "https://example.net",
    });
    const iconService = createWebsiteIconServiceMock();
    await createService(repository, undefined, undefined, iconService).update({
      ...createInput(),
      accountId,
      websiteUrl,
      previewIconUrl: "kura:bank",
    });
    expect(iconService.fetchIcon).not.toHaveBeenCalled();
    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({ websiteUrl, iconUrl: "kura:bank" }),
    );
  });

  it("上传头像图片前确认管理权限，并交给头像服务保存", async () => {
    const entityAvatarService = {
      downloadImage: vi.fn(),
      uploadImage: vi.fn(async () => "https://example.com/avatar.webp"),
    };
    const image = { bytes: new Uint8Array([1]), contentType: "image/webp" };
    const service = createAccountService({
      accountRepository: createRepository(),
      entityAvatarService,
      ledgerAccessService: createLedgerAccessService(),
      ledgerPlaceholderMemberQueryService: createPlaceholderQueryService(),
      websiteIconService: createWebsiteIconServiceMock(),
    });
    await expect(
      service.uploadAvatarImage({ ...image, ledgerId, userId }),
    ).resolves.toBe("https://example.com/avatar.webp");
    expect(entityAvatarService.uploadImage).toHaveBeenCalledWith({
      ...image,
      ledgerId,
    });

    const viewerService = createAccountService({
      accountRepository: createRepository(),
      entityAvatarService,
      ledgerAccessService: createLedgerAccessService("viewer"),
      ledgerPlaceholderMemberQueryService: createPlaceholderQueryService(),
    });
    await expect(
      viewerService.uploadAvatarImage({ ...image, ledgerId, userId }),
    ).rejects.toMatchObject({ code: accountErrorCodes.permissionDenied });
    await expect(
      viewerService.downloadAvatarImage({
        imageUrl: "https://example.com/a.png",
        ledgerId,
        userId,
      }),
    ).rejects.toMatchObject({ code: accountErrorCodes.permissionDenied });
  });

  it("没有管理权限时不获取网站图标", async () => {
    const service = createService(
      createRepository(),
      createLedgerAccessService("viewer"),
    );
    await expect(
      service.fetchIcon({ ledgerId, userId, websiteUrl }),
    ).rejects.toMatchObject({ code: accountErrorCodes.permissionDenied });
  });

  beforeEach(() => vi.clearAllMocks());

  it("新增账户表单只读取持有人资料，不读取账户和余额", async () => {
    const repository = createRepository();
    vi.mocked(repository.listDisplaySettings).mockResolvedValue([
      {
        display_color: "sky",
        display_name: "家里的成员",
        user_id: holderUserId,
      },
    ]);

    const options = await createService(repository).getCreateFormOptions({
      ledgerId,
      userId,
    });

    expect(options.holderOptions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          display_color: "sky",
          display_name: "家里的成员",
          user_id: holderUserId,
        }),
      ]),
    );
    expect(options.placeholderHolderOptions).toEqual([
      { display_name: "奶奶", placeholder_id: placeholderId },
    ]);
    expect(repository.listAccounts).not.toHaveBeenCalled();
    expect(repository.listAccountIdsWithTransactions).not.toHaveBeenCalled();
    expect(repository.listHolders).not.toHaveBeenCalled();
    expect(repository.findActiveLedger).not.toHaveBeenCalled();
  });

  it("非管理成员不能读取新增账户表单选项", async () => {
    const repository = createRepository();
    await expect(
      createService(
        repository,
        createLedgerAccessService("viewer"),
      ).getCreateFormOptions({ ledgerId, userId }),
    ).rejects.toMatchObject({ code: accountErrorCodes.permissionDenied });
    expect(repository.listActiveMembers).not.toHaveBeenCalled();
  });

  it("读取账户页面时通过账本窄接口校验权限并聚合成员信息", async () => {
    const repository = createRepository();
    const ledgerAccessService = createLedgerAccessService();
    vi.mocked(repository.listAccounts).mockResolvedValue([cashAccountRow]);
    vi.mocked(repository.listHolders).mockResolvedValue([
      {
        account_id: accountId,
        id: "00000000-0000-4000-8000-000000000051",
        role: "owner",
        placeholder_id: null,
        share_ratio: null,
        user_id: holderUserId,
      },
    ]);
    vi.mocked(repository.listDisplaySettings).mockResolvedValue([
      {
        display_color: "sky",
        display_name: "家里的成员",
        user_id: holderUserId,
      },
    ]);
    const service = createService(repository, ledgerAccessService);

    const view = await service.getView({ ledgerId, userId });

    expect(ledgerAccessService.getActiveMemberRole).toHaveBeenCalledWith({
      ledgerId,
      userId,
    });
    expect(view).toEqual(
      expect.objectContaining({
        baseCurrency: "JPY",
        canManageAccounts: true,
        canWriteTransactions: true,
      }),
    );
    expect(view.accounts[0].holders[0]).toEqual(
      expect.objectContaining({
        display_color: "sky",
        display_name: "家里的成员",
        user_id: holderUserId,
      }),
    );
    expect(view.holderOptions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          display_name: "家里的成员",
          user_id: holderUserId,
        }),
      ]),
    );
    expect(view.accounts[0].has_transactions).toBe(false);
    expect(repository.listAccounts).toHaveBeenCalledWith(ledgerId, undefined);
    expect(repository.listHolders).toHaveBeenCalledWith(ledgerId, [accountId]);
  });

  it("已有交易的账户在视图中标记为不能修改币种", async () => {
    const repository = createRepository();
    vi.mocked(repository.listAccounts).mockResolvedValue([cashAccountRow]);
    vi.mocked(repository.listAccountIdsWithTransactions).mockResolvedValue([
      accountId,
    ]);

    const view = await createService(repository).getView({ ledgerId, userId });

    expect(repository.listAccountIdsWithTransactions).toHaveBeenCalledWith(
      ledgerId,
    );
    expect(view.accounts[0].has_transactions).toBe(true);
  });

  it("includeArchived 透传给仓储以读取归档账户", async () => {
    const repository = createRepository();
    const service = createService(repository);

    await service.getView({ ledgerId, userId, includeArchived: true });

    expect(repository.listAccounts).toHaveBeenCalledWith(ledgerId, true);
  });

  it("非 active 成员在读取账户数据前被账本窄接口拒绝", async () => {
    const repository = createRepository();
    const service = createService(repository, createLedgerAccessService(null));

    await expect(service.getView({ ledgerId, userId })).rejects.toMatchObject({
      code: accountErrorCodes.ledgerInvalid,
    });
    expect(repository.findActiveLedger).not.toHaveBeenCalled();
    expect(repository.listActiveMembers).not.toHaveBeenCalled();
    expect(repository.listAccounts).not.toHaveBeenCalled();
  });

  it("普通成员可以读取账户但不能维护账户", async () => {
    const repository = createRepository();
    const service = createService(
      repository,
      createLedgerAccessService("member"),
    );

    await expect(service.getView({ ledgerId, userId })).resolves.toEqual(
      expect.objectContaining({ canManageAccounts: false }),
    );
    await expect(service.create(createInput())).rejects.toMatchObject({
      code: accountErrorCodes.permissionDenied,
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("创建账户前规范化字段并确认持有人属于当前账本", async () => {
    const repository = createRepository();
    const service = createService(repository);

    await expect(service.create(createInput())).resolves.toEqual({ accountId });

    expect(repository.create).toHaveBeenCalledWith({
      cardLastDigits: [],
      currency: "JPY",
      holderPlaceholderId: null,
      holderUserIds: [holderUserId],
      initialBalance: 1000,
      ledgerId,
      name: "现金",
      type: "cash",
    });
  });

  it("卡号后四位去重后保存，格式不对时拒绝", async () => {
    const repository = createRepository();
    const service = createService(repository);

    await service.create({
      ...createInput(),
      cardLastDigits: ["6337", "6337", "1024"],
    });
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ cardLastDigits: ["6337", "1024"] }),
    );

    await expect(
      service.create({ ...createInput(), cardLastDigits: ["633"] }),
    ).rejects.toMatchObject({ code: accountErrorCodes.cardLastDigitsInvalid });
  });

  it("保留数据库同维度重名冲突，不增加账本全局预判重", async () => {
    const repository = createRepository();
    const service = createService(repository);
    const error = new ConflictError(
      accountErrorCodes.nameDuplicate,
      accountErrorMessages[accountErrorCodes.nameDuplicate],
    );
    vi.mocked(repository.create).mockRejectedValue(error);
    await expect(service.create(createInput())).rejects.toBe(error);
    expect(repository.listAccounts).not.toHaveBeenCalled();
  });

  it("允许不指定任何持有人创建账户", async () => {
    const repository = createRepository();
    const service = createService(repository);

    await expect(
      service.create({ ...createInput(), holderUserIds: [] }),
    ).resolves.toEqual({ accountId });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ holderUserIds: [] }),
    );
  });

  it("持有人不是当前账本有效成员时拒绝创建", async () => {
    const repository = createRepository();
    const service = createService(repository);

    await expect(
      service.create({
        ...createInput(),
        holderUserIds: ["00000000-0000-4000-8000-000000000099"],
      }),
    ).rejects.toMatchObject({ code: accountErrorCodes.holderInvalid });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("持有人超过 1 个时拒绝创建", async () => {
    const repository = createRepository();
    const service = createService(repository);

    await expect(
      service.create({
        ...createInput(),
        holderUserIds: [userId, holderUserId],
      }),
    ).rejects.toMatchObject({ code: accountErrorCodes.holderTooMany });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("更新不存在或已删除的账户时返回 account_not_found", async () => {
    const repository = createRepository();
    vi.mocked(repository.findActiveAccount).mockResolvedValue(null);
    const service = createService(repository);

    await expect(
      service.update({ ...createInput(), accountId }),
    ).rejects.toMatchObject({ code: accountErrorCodes.accountNotFound });
    expect(repository.update).not.toHaveBeenCalled();
  });

  it("删除成功时写入固定时间和当前用户", async () => {
    const repository = createRepository();
    const service = createAccountService({
      accountRepository: repository,
      ledgerAccessService: createLedgerAccessService(),
      ledgerPlaceholderMemberQueryService: createPlaceholderQueryService(),
      now: () => new Date("2026-07-21T00:00:00.000Z"),
    });

    await expect(
      service.archive({ accountId, ledgerId, userId }),
    ).resolves.toBe(undefined);
    expect(repository.archive).toHaveBeenCalledWith({
      accountId,
      archivedAt: "2026-07-21T00:00:00.000Z",
      ledgerId,
      userId,
    });
    expect(repository.listActiveMembers).not.toHaveBeenCalled();
  });

  it("交易上下文保留已归档账户的历史显示信息", async () => {
    const repository = createRepository();
    vi.mocked(repository.findSummariesByIds).mockResolvedValue([
      { currency: "JPY", id: accountId, name: "已归档现金", type: "cash" },
    ]);
    const service = createService(repository);

    await expect(
      service.getTransactionContext({
        accountIds: [accountId],
        ledgerId,
        userId,
      }),
    ).resolves.toMatchObject({
      accounts: [{ currency: "JPY", id: accountId, name: "已归档现金" }],
    });
    expect(repository.findSummariesByIds).toHaveBeenCalledWith(ledgerId, [
      accountId,
    ]);
    expect(repository.listAccounts).not.toHaveBeenCalled();
  });
});

describe("余额调整", () => {
  it("将目标余额和独立备注一次性交给原子保存", async () => {
    const repository = createRepository();
    await createService(repository).update({
      ...createInput(),
      accountId,
      targetBalance: -250,
      balanceAdjustmentNote: " 盘点 ",
    });
    expect(repository.update).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        accountId,
        targetBalance: -250,
        balanceAdjustmentNote: "盘点",
      }),
    );
  });
  it("停用状态交给保存，没传时不改（#1597）", async () => {
    const repository = createRepository();
    const service = createService(repository);
    await service.update({ ...createInput(), accountId, isDisabled: true });
    expect(repository.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ isDisabled: true }),
    );

    await service.update({ ...createInput(), accountId });
    expect(repository.update).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ isDisabled: expect.anything() }),
    );
  });
  it.each([NaN, Infinity, 1.001, 1e12])(
    "拒绝无效目标余额 %s",
    async (targetBalance) => {
      const repository = createRepository();
      await expect(
        createService(repository).update({
          ...createInput(),
          accountId,
          targetBalance,
        }),
      ).rejects.toMatchObject({ code: accountErrorCodes.balanceInvalid });
      expect(repository.update).not.toHaveBeenCalled();
    },
  );
  it("非管理成员不能调整余额", async () => {
    const repository = createRepository();
    await expect(
      createService(repository, createLedgerAccessService("member")).update({
        ...createInput(),
        accountId,
        targetBalance: 10,
      }),
    ).rejects.toMatchObject({ name: "AuthorizationError" });
    expect(repository.update).not.toHaveBeenCalled();
  });
});

describe("AccountService 占位持有人", () => {
  const placeholderHolder = {
    account_id: accountId,
    id: "00000000-0000-4000-8000-000000000052",
    placeholder_id: placeholderId,
    role: "owner" as const,
    share_ratio: null,
    user_id: null,
  };

  function mockPlaceholderAccount(repository: AccountRepository) {
    vi.mocked(repository.listAccounts).mockResolvedValue([
      {
        created_at: "2026-07-01T00:00:00.000Z",
        currency: "JPY",
        current_balance: "0",
        id: accountId,
        initial_balance: "0",
        is_archived: false,
        card_last_digits: [],
        is_disabled: false,
        website_url: null,
        icon_url: null,
        name: "奶奶的钱包",
        sort_order: 0,
        type: "cash",
      },
    ]);
    vi.mocked(repository.listHolders).mockResolvedValue([placeholderHolder]);
  }

  it("读取路径显示占位名字，不用占位 ID 查询用户，也不会变成无持有人", async () => {
    const repository = createRepository();
    mockPlaceholderAccount(repository);

    const view = await createService(repository).getView({ ledgerId, userId });

    expect(view.accounts[0].holders).toEqual([
      expect.objectContaining({
        display_color: null,
        display_name: "奶奶",
        email: null,
        kind: "placeholder",
        placeholder_id: placeholderId,
        user_id: null,
      }),
    ]);
    const queriedUserIds = vi
      .mocked(repository.listUsers)
      .mock.calls.flatMap(([ids]) => ids);
    expect(queriedUserIds).not.toContain(placeholderId);
    expect(view.placeholderHolderOptions).toEqual([
      { display_name: "奶奶", placeholder_id: placeholderId },
    ]);
    // 占位不是成员候选。
    expect(view.holderOptions.map((option) => option.user_id)).not.toContain(
      placeholderId,
    );
  });

  it("交易筛选的持有人候选：成员用账本显示名，占位显示名字，含归档账户并去重", async () => {
    const repository = createRepository();
    mockPlaceholderAccount(repository);
    vi.mocked(repository.listHolders).mockResolvedValue([
      placeholderHolder,
      {
        ...placeholderHolder,
        id: "00000000-0000-4000-8000-000000000053",
        placeholder_id: null,
        user_id: holderUserId,
      },
      {
        ...placeholderHolder,
        account_id: "00000000-0000-4000-8000-000000000046",
        id: "00000000-0000-4000-8000-000000000054",
        placeholder_id: null,
        user_id: holderUserId,
      },
    ]);
    vi.mocked(repository.listDisplaySettings).mockResolvedValue([
      { display_color: "sky", display_name: "妻子", user_id: holderUserId },
    ]);

    const options = await createService(
      repository,
    ).listTransactionHolderOptions({ ledgerId, userId });

    expect(options).toEqual([
      { id: placeholderId, name: "奶奶" },
      { id: holderUserId, name: "妻子" },
    ]);
    expect(repository.listAccounts).toHaveBeenCalledWith(ledgerId, true);
    expect(vi.mocked(repository.listUsers).mock.calls).toEqual([
      [[holderUserId]],
    ]);
  });

  it("记账用账户候选带账户类型、账户个性色与持有人显示名和个性色，只含未归档账户", async () => {
    const repository = createRepository();
    mockPlaceholderAccount(repository);
    vi.mocked(repository.listHolders).mockResolvedValue([
      placeholderHolder,
      {
        ...placeholderHolder,
        id: "00000000-0000-4000-8000-000000000053",
        placeholder_id: null,
        user_id: holderUserId,
      },
    ]);
    vi.mocked(repository.listDisplaySettings).mockResolvedValue([
      { display_color: "sky", display_name: "妻子", user_id: holderUserId },
    ]);

    const options = await createService(
      repository,
    ).listTransactionOptionsWithHolders({ ledgerId, userId });

    expect(options).toEqual([
      expect.objectContaining({
        // 成员持有人只有一位：与明细列表行相同，账户名取其个性色。
        color: "sky",
        holders: [
          { display_color: null, display_name: "奶奶" },
          { display_color: "sky", display_name: "妻子" },
        ],
        type: "cash",
      }),
    ]);
    expect(Object.keys(options[0]).sort()).toEqual([
      "card_last_digits",
      "color",
      "currency",
      "holders",
      "icon_url",
      "id",
      "is_disabled",
      "name",
      "type",
    ]);
    expect(repository.listAccounts).toHaveBeenCalledWith(ledgerId);
  });

  it("创建时把占位 ID 透传给 Repository，且不传用户持有人", async () => {
    const repository = createRepository();

    await createService(repository).create({
      ...createInput(),
      holderPlaceholderId: placeholderId.toUpperCase(),
      holderUserIds: [],
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        holderPlaceholderId: placeholderId,
        holderUserIds: [],
      }),
    );
  });

  it("编辑时保持占位持有人", async () => {
    const repository = createRepository();

    await createService(repository).update({
      ...createInput(),
      accountId,
      holderPlaceholderId: placeholderId,
      holderUserIds: [],
    });

    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        holderPlaceholderId: placeholderId,
        holderUserIds: [],
      }),
    );
  });

  it("同时指定成员与占位时拒绝", async () => {
    const repository = createRepository();

    await expect(
      createService(repository).create({
        ...createInput(),
        holderPlaceholderId: placeholderId,
        holderUserIds: [holderUserId],
      }),
    ).rejects.toMatchObject({
      code: accountErrorCodes.holderIdentityInvalid,
      name: "ValidationError",
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("占位不属于该账本或已被认领时预检失败", async () => {
    const repository = createRepository();
    const service = createService(
      repository,
      createLedgerAccessService(),
      createPlaceholderQueryService([]),
    );

    await expect(
      service.update({
        ...createInput(),
        accountId,
        holderPlaceholderId: placeholderId,
        holderUserIds: [],
      }),
    ).rejects.toMatchObject({
      code: accountErrorCodes.placeholderUnavailable,
      message: accountErrorMessages[accountErrorCodes.placeholderUnavailable],
      name: "ConflictError",
    });
    expect(repository.update).not.toHaveBeenCalled();
  });
});
