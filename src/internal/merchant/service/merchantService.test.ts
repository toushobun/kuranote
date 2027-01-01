// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { LedgerAccessService } from "internal/ledger";
import {
  merchantErrorCodes,
  merchantErrorMessages,
} from "internal/merchant/errors";
import type { MerchantRepository } from "internal/merchant/repository/merchantRepository";
import type { WebsiteIconService } from "internal/shared/websiteIcon/websiteIconService";
import { createMerchantService } from "internal/merchant/service/merchantService";
import { merchantUntaggedFilterId } from "internal/merchant/entity/merchantSummary";
import {
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  NotFoundError,
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const merchantId = "00000000-0000-4000-8000-000000001001";
const aliasId = "00000000-0000-4000-8000-000000001002";
const tagId = "00000000-0000-4000-8000-000000002001";

const activeMerchant = {
  aliases: [],
  created_at: "2026-01-01T00:00:00.000Z",
  display_name: "LIFE",
  icon_url: null,
  id: merchantId,
  name: "LIFE",
  note: null,
  sort_order: 0,
  tags: [],
  website_url: null,
};

function createRepository(
  overrides: Partial<MerchantRepository> = {},
): MerchantRepository {
  return {
    listExportTagNames: vi.fn().mockResolvedValue([]),
    archiveMerchants: vi.fn().mockResolvedValue(1),
    archiveTag: vi.fn().mockResolvedValue(true),
    createMerchant: vi.fn().mockResolvedValue(merchantId),
    createTag: vi.fn().mockResolvedValue(tagId),
    findActiveMerchant: vi.fn().mockResolvedValue(true),
    findActiveMerchantData: vi.fn().mockResolvedValue(null),
    findActiveTag: vi.fn().mockResolvedValue(null),
    findSummariesByIds: vi.fn().mockResolvedValue([]),
    listActive: vi.fn().mockResolvedValue({ merchants: [], tags: [] }),
    listActiveSummaries: vi.fn().mockResolvedValue([]),
    listActiveSummariesWithTags: vi.fn(),
    listActiveTagIds: vi.fn().mockResolvedValue([]),
    listActiveTags: vi.fn().mockResolvedValue([]),
    listRecordCounts: vi.fn().mockResolvedValue(new Map()),
    mergeMerchants: vi.fn().mockResolvedValue(true),
    reorderTags: vi.fn(),
    reorder: vi.fn(),
    updateMerchant: vi.fn().mockResolvedValue(true),
    updateTag: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

function createLedgerAccessService(
  overrides: Partial<LedgerAccessService> = {},
): LedgerAccessService {
  return {
    getActiveMemberRole: vi.fn().mockResolvedValue("owner"),
    ...overrides,
  };
}

function createService(
  repository: MerchantRepository = createRepository(),
  ledgerAccessService: LedgerAccessService = createLedgerAccessService(),
  currentUserId: string | null = userId,
  merchantIconService: Pick<WebsiteIconService, "fetchIcon"> = {
    fetchIcon: vi.fn(async (websiteUrl: string) => ({
      url: "https://t2.gstatic.com/faviconV2?url=https://example.com",
      websiteUrl,
    })),
  },
  logger: Logger = {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
) {
  return createMerchantService({
    currentUserId,
    ledgerAccessService,
    logger,
    merchantIconService,
    merchantRepository: repository,
  });
}

describe("createMerchantService", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("未登录时拒绝读取商家列表", async () => {
    await expect(
      createService(createRepository(), createLedgerAccessService(), null).list(
        { keyword: "", ledgerId },
      ),
    ).rejects.toBeInstanceOf(AuthenticationError);
  });

  it("非活动账本成员时拒绝读取", async () => {
    const ledgerAccessService = createLedgerAccessService({
      getActiveMemberRole: vi.fn().mockResolvedValue(null),
    });

    await expect(
      createService(createRepository(), ledgerAccessService).listActiveOptions({
        ledgerId,
      }),
    ).rejects.toMatchObject({ code: merchantErrorCodes.ledgerInvalid });
  });

  it("记账用商家候选只需读取权限", async () => {
    const options = { merchants: [], tags: [] };
    const repository = createRepository({
      listActiveSummariesWithTags: vi.fn().mockResolvedValue(options),
    });
    const ledgerAccessService = createLedgerAccessService({
      getActiveMemberRole: vi.fn().mockResolvedValue("viewer"),
    });

    await expect(
      createService(repository, ledgerAccessService).listActiveOptionsWithTags({
        ledgerId,
      }),
    ).resolves.toBe(options);
    expect(repository.listActiveSummariesWithTags).toHaveBeenCalledWith(
      ledgerId,
    );
  });

  it("普通成员可以读取但不能维护商家", async () => {
    const repository = createRepository();
    const ledgerAccessService = createLedgerAccessService({
      getActiveMemberRole: vi.fn().mockResolvedValue("member"),
    });
    const service = createService(repository, ledgerAccessService);

    await expect(service.listActiveOptions({ ledgerId })).resolves.toEqual([]);
    await expect(
      service.createMerchant({
        ledgerId,
        name: "LIFE",
        note: null,
        siteUrl: null,
      }),
    ).rejects.toBeInstanceOf(AuthorizationError);
    expect(repository.createMerchant).not.toHaveBeenCalled();
  });

  it("管理员创建商家时由 Service 注入当前用户 ID", async () => {
    const repository = createRepository();
    const fetchIcon = vi.fn(async (websiteUrl: string) => ({
      url: "https://t2.gstatic.com/faviconV2?url=https://example.com",
      websiteUrl,
    }));
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
    );

    await service.createMerchant({
      ledgerId,
      name: "LIFE",
      note: "常用超市",
      siteUrl: "https://example.com",
    });

    expect(repository.createMerchant).toHaveBeenCalledWith({
      iconUrl: expect.stringContaining("t2.gstatic.com"),
      ledgerId,
      name: "LIFE",
      note: "常用超市",
      siteUrl: "https://example.com",
      tagIds: [],
      userId,
    });
    expect(fetchIcon).toHaveBeenCalledWith("https://example.com");
  });

  it("创建商家时图标抓取失败仍保存商家", async () => {
    const repository = createRepository();
    const fetchIcon = vi.fn().mockRejectedValue(new Error("provider failed"));
    const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
      logger,
    );

    await expect(
      service.createMerchant({
        ledgerId,
        name: "LIFE",
        note: null,
        siteUrl: "https://example.com",
      }),
    ).resolves.toBe(merchantId);
    expect(repository.createMerchant).toHaveBeenCalledWith(
      expect.objectContaining({ iconUrl: null }),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "[merchant] failed to fetch icon while saving merchant",
      { errorName: "Error", ledgerId },
    );
  });

  it("创建商家时复用与网址匹配的预览图标", async () => {
    const repository = createRepository();
    const fetchIcon = vi.fn();
    const previewIconUrl =
      "https://project.supabase.co/storage/v1/object/public/website-icons/example.com";
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
    );

    await service.createMerchant({
      ledgerId,
      name: "LIFE",
      note: null,
      previewIconUrl,
      siteUrl: "https://example.com/products",
    });

    expect(fetchIcon).not.toHaveBeenCalled();
    expect(repository.createMerchant).toHaveBeenCalledWith(
      expect.objectContaining({ iconUrl: previewIconUrl }),
    );
  });

  it("商家详情：普通成员也能读取，并返回不能编辑", async () => {
    const repository = createRepository({
      findActiveMerchantData: vi.fn().mockResolvedValue(activeMerchant),
    });
    const service = createService(
      repository,
      createLedgerAccessService({
        getActiveMemberRole: vi.fn().mockResolvedValue("member"),
      }),
    );

    await expect(
      service.getMerchantProfile({ ledgerId, merchantId }),
    ).resolves.toEqual({ canManageMerchants: false, merchant: activeMerchant });
  });

  it("商家详情：商家不存在时报 NotFound", async () => {
    await expect(
      createService().getMerchantProfile({ ledgerId, merchantId }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("网址变化时重新抓取图标并随商家更新落库", async () => {
    const repository = createRepository({
      findActiveMerchantData: vi.fn().mockResolvedValue({
        ...activeMerchant,
        icon_url: "https://t1.gstatic.com/old",
        website_url: "https://old.example.com",
      }),
    });
    const fetchIcon = vi.fn(async (websiteUrl: string) => ({
      url: "https://t2.gstatic.com/faviconV2?url=https://new.example.com",
      websiteUrl,
    }));
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
    );

    await service.updateMerchant({
      addedAliases: [],
      archivedAliasIds: [],
      preferredAlias: null,
      ledgerId,
      merchantId,
      name: "LIFE",
      note: null,
      siteUrl: "https://new.example.com",
    });

    expect(fetchIcon).toHaveBeenCalledWith("https://new.example.com");
    expect(repository.updateMerchant).toHaveBeenCalledWith(
      expect.objectContaining({
        iconUrl: "https://t2.gstatic.com/faviconV2?url=https://new.example.com",
        siteUrl: "https://new.example.com",
      }),
    );
  });

  it("更新商家时图标抓取失败仍保存其他修改", async () => {
    const repository = createRepository({
      findActiveMerchantData: vi.fn().mockResolvedValue({
        ...activeMerchant,
        icon_url: "https://t1.gstatic.com/old",
        website_url: "https://old.example.com",
      }),
    });
    const fetchIcon = vi.fn().mockRejectedValue(new Error("provider failed"));
    const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
      logger,
    );

    await expect(
      service.updateMerchant({
        addedAliases: [],
        archivedAliasIds: [],
        preferredAlias: null,
        ledgerId,
        merchantId,
        name: "新名称",
        note: "新备注",
        siteUrl: "https://new.example.com",
      }),
    ).resolves.toBeUndefined();
    expect(repository.updateMerchant).toHaveBeenCalledWith(
      expect.objectContaining({
        iconUrl: null,
        name: "新名称",
        note: "新备注",
      }),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "[merchant] failed to fetch icon while saving merchant",
      { errorName: "Error", ledgerId },
    );
  });

  it("编辑页选了预设图标时保存预设图标，不抓取网站图标", async () => {
    const repository = createRepository({
      findActiveMerchantData: vi.fn().mockResolvedValue({
        ...activeMerchant,
        icon_url: null,
        website_url: "https://old.example.com",
      }),
    });
    const fetchIcon = vi.fn();
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
    );

    await service.updateMerchant({
      addedAliases: [],
      archivedAliasIds: [],
      preferredAlias: null,
      ledgerId,
      merchantId,
      name: "面包店",
      note: null,
      previewIconUrl: "kura:bread",
      siteUrl: "https://new.example.com",
    });

    expect(fetchIcon).not.toHaveBeenCalled();
    expect(repository.updateMerchant).toHaveBeenCalledWith(
      expect.objectContaining({ iconUrl: "kura:bread" }),
    );
  });

  it("编辑页改用文字图标时网址没变也清除头像", async () => {
    const repository = createRepository({
      findActiveMerchantData: vi.fn().mockResolvedValue({
        ...activeMerchant,
        icon_url:
          "https://project.supabase.co/storage/v1/object/public/website-icons/example.com",
        website_url: "https://example.com",
      }),
    });
    const fetchIcon = vi.fn();
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
    );

    await service.updateMerchant({
      addedAliases: [],
      archivedAliasIds: [],
      preferredAlias: null,
      ledgerId,
      merchantId,
      name: "LIFE",
      note: null,
      previewIconUrl: null,
      siteUrl: "https://example.com",
    });

    expect(fetchIcon).not.toHaveBeenCalled();
    expect(repository.updateMerchant).toHaveBeenCalledWith(
      expect.objectContaining({ iconUrl: null }),
    );
  });

  it("内部更新没传头像时沿用预设图标和本账本的图片", async () => {
    const ownImage = `https://project.supabase.co/storage/v1/object/public/entity-avatars/${ledgerId}/0f8fad5b-d9cb-469f-a165-70867728950e.webp`;
    for (const iconUrl of ["kura:coffee", ownImage]) {
      const repository = createRepository({
        findActiveMerchantData: vi.fn().mockResolvedValue({
          ...activeMerchant,
          icon_url: iconUrl,
          website_url: null,
        }),
      });
      const service = createService(repository);

      await service.updateMerchant({
        addedAliases: ["别名"],
        archivedAliasIds: [],
        preferredAlias: null,
        ledgerId,
        merchantId,
        name: "LIFE",
        note: null,
        siteUrl: null,
      });

      expect(repository.updateMerchant).toHaveBeenCalledWith(
        expect.objectContaining({ iconUrl }),
      );
    }
  });

  it("网址未变化时沿用缓存且不重复抓取", async () => {
    const repository = createRepository({
      findActiveMerchantData: vi.fn().mockResolvedValue({
        ...activeMerchant,
        icon_url:
          "https://project.supabase.co/storage/v1/object/public/website-icons/example.com",
        website_url: "https://example.com",
      }),
    });
    const fetchIcon = vi.fn();
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
    );

    await service.updateMerchant({
      addedAliases: [],
      archivedAliasIds: [],
      preferredAlias: null,
      ledgerId,
      merchantId,
      name: "LIFE",
      note: null,
      siteUrl: "https://example.com",
    });

    expect(fetchIcon).not.toHaveBeenCalled();
    expect(repository.updateMerchant).toHaveBeenCalledWith(
      expect.objectContaining({
        iconUrl:
          "https://project.supabase.co/storage/v1/object/public/website-icons/example.com",
      }),
    );
  });

  it("网址未变化但头像仍是旧版 Google 地址时换成 Storage 地址", async () => {
    const repository = createRepository({
      findActiveMerchantData: vi.fn().mockResolvedValue({
        ...activeMerchant,
        icon_url: "https://t2.gstatic.com/faviconV2?url=https://example.com",
        website_url: "https://example.com",
      }),
    });
    const fetchIcon = vi.fn(async (websiteUrl: string) => ({
      url: "https://project.supabase.co/storage/v1/object/public/website-icons/example.com",
      websiteUrl,
    }));
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
    );

    await service.updateMerchant({
      addedAliases: [],
      archivedAliasIds: [],
      preferredAlias: null,
      ledgerId,
      merchantId,
      name: "LIFE",
      note: null,
      siteUrl: "https://example.com",
    });

    expect(fetchIcon).toHaveBeenCalledWith("https://example.com");
    expect(repository.updateMerchant).toHaveBeenCalledWith(
      expect.objectContaining({
        iconUrl:
          "https://project.supabase.co/storage/v1/object/public/website-icons/example.com",
      }),
    );
  });

  it("保存商家修改时复用编辑页获取的图标预览", async () => {
    const repository = createRepository({
      findActiveMerchantData: vi.fn().mockResolvedValue({
        ...activeMerchant,
        icon_url: "https://t1.gstatic.com/old",
        website_url: "https://old.example.com",
      }),
    });
    const fetchIcon = vi.fn();
    const previewIconUrl =
      "https://project.supabase.co/storage/v1/object/public/website-icons/new.example.com";
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
    );

    await service.updateMerchant({
      addedAliases: [],
      archivedAliasIds: [],
      preferredAlias: null,
      ledgerId,
      merchantId,
      name: "LIFE",
      note: null,
      previewIconUrl,
      siteUrl: "https://new.example.com/path",
    });

    expect(fetchIcon).not.toHaveBeenCalled();
    expect(repository.updateMerchant).toHaveBeenCalledWith(
      expect.objectContaining({
        iconUrl: previewIconUrl,
        siteUrl: "https://new.example.com/path",
      }),
    );
  });

  it("清空网址时同步清除旧图标缓存", async () => {
    const repository = createRepository({
      findActiveMerchantData: vi.fn().mockResolvedValue({
        ...activeMerchant,
        icon_url: "https://t2.gstatic.com/cached",
        website_url: "https://example.com",
      }),
    });
    const fetchIcon = vi.fn();
    const service = createService(
      repository,
      createLedgerAccessService(),
      userId,
      { fetchIcon },
    );

    await service.updateMerchant({
      addedAliases: [],
      archivedAliasIds: [],
      preferredAlias: null,
      ledgerId,
      merchantId,
      name: "LIFE",
      note: null,
      siteUrl: null,
    });

    expect(fetchIcon).not.toHaveBeenCalled();
    expect(repository.updateMerchant).toHaveBeenCalledWith(
      expect.objectContaining({ iconUrl: null, siteUrl: null }),
    );
  });

  it("创建商家只读取未归档标签 ID 进行校验", async () => {
    const repository = createRepository({
      listActiveTagIds: vi.fn().mockResolvedValue([tagId]),
    });

    await createService(repository).createMerchant({
      ledgerId,
      name: "LIFE",
      note: null,
      siteUrl: null,
      tagIds: [tagId],
    });

    expect(repository.listActiveTagIds).toHaveBeenCalledWith(ledgerId);
    expect(repository.listActiveTags).not.toHaveBeenCalled();
  });

  it("创建标签由 Repository 原子分配排序，并返回新标签 id", async () => {
    const repository = createRepository();

    await expect(
      createService(repository).createTag({
        icon: "supermarket",
        ledgerId,
        name: "超市",
      }),
    ).resolves.toBe(tagId);

    expect(repository.createTag).toHaveBeenCalledWith({
      icon: "supermarket",
      ledgerId,
      name: "超市",
    });
    expect(repository.listActiveTags).not.toHaveBeenCalled();
  });

  it("API 商家列表读取不需要 SSR 账本名称", async () => {
    const repository = createRepository();

    await expect(
      createService(repository).list({ keyword: "LIFE", ledgerId }),
    ).resolves.toEqual({
      canManageMerchants: true,
      merchants: [],
      selectedTag: null,
      tagFilterError: null,
      tags: [],
      untaggedCount: 0,
      untaggedSelected: false,
    });
    expect(repository.listActive).toHaveBeenCalledWith(ledgerId);
  });

  it("商家列表读取会附加权限并按名称、别名或备注筛选", async () => {
    const repository = createRepository({
      listActive: vi.fn().mockResolvedValue({
        merchants: [
          {
            aliases: [
              {
                alias: "来福",
                created_at: "2026-01-01T00:00:00.000Z",
                id: aliasId,
                merchant_id: merchantId,
                is_preferred: false,
                sort_order: 0,
              },
            ],
            created_at: "2026-01-01T00:00:00.000Z",
            display_name: "LIFE",
            icon_url: null,
            id: merchantId,
            name: "LIFE",
            note: "家附近",
            sort_order: 0,
            tags: [],
            website_url: null,
          },
        ],
        tags: [],
      }),
    });

    for (const keyword of ["LIFE", "来福", "附近"]) {
      await expect(
        createService(repository).list({ keyword, ledgerId }),
      ).resolves.toMatchObject({
        canManageMerchants: true,
        merchants: [{ id: merchantId }],
      });
    }
  });

  it("标签筛选与关键词按 AND 生效且徽标计数不受筛选影响", async () => {
    const tag = {
      icon: "supermarket",
      id: tagId,
      merchant_count: 1,
      name: "超市",
      sort_order: 0,
    };
    const merchant = {
      aliases: [],
      created_at: "2026-01-01T00:00:00.000Z",
      display_name: "LIFE",
      icon_url: null,
      id: merchantId,
      name: "LIFE",
      note: null,
      sort_order: 0,
      tags: [tag],
      website_url: null,
    };
    const repository = createRepository({
      listActive: vi.fn().mockResolvedValue({
        merchants: [
          merchant,
          {
            ...merchant,
            display_name: "Amazon",
            id: `${merchantId.slice(0, -1)}2`,
            name: "Amazon",
            tags: [],
          },
        ],
        tags: [tag],
      }),
    });

    await expect(
      createService(repository).list({ keyword: "LIFE", ledgerId, tagId }),
    ).resolves.toMatchObject({
      merchants: [{ id: merchantId }],
      selectedTag: { id: tagId, merchant_count: 1 },
      tags: [{ id: tagId, merchant_count: 1 }],
    });
    expect(repository.listActiveTags).not.toHaveBeenCalled();
  });

  it("筛选「其他」只返回没有任何分类的商家，并返回未分类商家数 #1250", async () => {
    const tag = {
      icon: "supermarket",
      id: tagId,
      merchant_count: 1,
      name: "超市",
      sort_order: 0,
    };
    const base = {
      aliases: [],
      created_at: "2026-01-01T00:00:00.000Z",
      icon_url: null,
      note: null,
      sort_order: 0,
      website_url: null,
    };
    const repository = createRepository({
      listActive: vi.fn().mockResolvedValue({
        merchants: [
          {
            ...base,
            display_name: "LIFE",
            id: merchantId,
            name: "LIFE",
            tags: [tag],
          },
          {
            ...base,
            display_name: "Amazon",
            id: `${merchantId.slice(0, -1)}2`,
            name: "Amazon",
            tags: [],
          },
          {
            ...base,
            display_name: "Apple",
            id: `${merchantId.slice(0, -1)}3`,
            name: "Apple",
            tags: [],
          },
        ],
        tags: [tag],
      }),
    });
    const service = createService(repository);

    await expect(
      service.list({
        keyword: "Am",
        ledgerId,
        tagId: merchantUntaggedFilterId,
      }),
    ).resolves.toMatchObject({
      merchants: [{ name: "Amazon" }],
      selectedTag: null,
      tagFilterError: null,
      untaggedCount: 2,
      untaggedSelected: true,
    });
    await expect(
      service.list({ keyword: "", ledgerId }),
    ).resolves.toMatchObject({ untaggedCount: 2, untaggedSelected: false });
  });

  it("已归档或不存在的标签返回空结果并说明筛选已失效", async () => {
    const repository = createRepository({
      listActive: vi.fn().mockResolvedValue({
        merchants: [
          {
            aliases: [],
            created_at: "2026-01-01T00:00:00.000Z",
            display_name: "LIFE",
            icon_url: null,
            id: merchantId,
            name: "LIFE",
            note: null,
            sort_order: 0,
            tags: [],
            website_url: null,
          },
        ],
        tags: [],
      }),
    });

    await expect(
      createService(repository).list({ keyword: "", ledgerId, tagId }),
    ).resolves.toMatchObject({
      merchants: [],
      selectedTag: null,
      tagFilterError:
        merchantErrorMessages[merchantErrorCodes.merchantTagInvalid],
      tags: [],
    });
  });

  it("更新或归档不存在的标签时统一返回校验错误", async () => {
    const repository = createRepository();
    const service = createService(repository);

    await expect(
      service.archiveTag({ ledgerId, tagId }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      service.updateTag({ icon: "supermarket", ledgerId, name: "超市", tagId }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(repository.archiveTag).not.toHaveBeenCalled();
    expect(repository.updateTag).not.toHaveBeenCalled();
  });

  it("商家更新或归档在前置检查后未命中时返回 409", async () => {
    const repository = createRepository({
      archiveMerchants: vi.fn().mockResolvedValue(0),
      findActiveMerchantData: vi.fn().mockResolvedValue(activeMerchant),
      updateMerchant: vi.fn().mockResolvedValue(false),
    });
    const service = createService(repository);

    await expect(
      service.archiveMerchant({ ledgerId, merchantId }),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(
      service.updateMerchant({
        addedAliases: [],
        archivedAliasIds: [],
        preferredAlias: null,
        ledgerId,
        merchantId,
        name: "LIFE",
        note: null,
        siteUrl: null,
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("多选删除（#1327）一次归档所选商家，已经被删除的计入跳过", async () => {
    const otherMerchantId = "00000000-0000-4000-8000-0000000000aa";
    const repository = createRepository({
      archiveMerchants: vi.fn().mockResolvedValue(1),
    });
    const service = createService(repository);

    await expect(
      service.archiveMerchants({
        ledgerId,
        merchantIds: [merchantId, otherMerchantId],
      }),
    ).resolves.toEqual({ deletedCount: 1, skippedCount: 1 });
    expect(repository.archiveMerchants).toHaveBeenCalledWith({
      ledgerId,
      merchantIds: [merchantId, otherMerchantId],
      userId,
    });
  });

  it("多选删除商家需要管理权限", async () => {
    const repository = createRepository();
    const service = createService(
      repository,
      createLedgerAccessService({
        getActiveMemberRole: vi.fn().mockResolvedValue("member"),
      }),
    );

    await expect(
      service.archiveMerchants({ ledgerId, merchantIds: [merchantId] }),
    ).rejects.toBeInstanceOf(AuthorizationError);
    expect(repository.archiveMerchants).not.toHaveBeenCalled();
  });

  it("商家不存在或已归档时更新与归档返回 404", async () => {
    const repository = createRepository({
      findActiveMerchant: vi.fn().mockResolvedValue(false),
    });
    const service = createService(repository);

    await expect(
      service.archiveMerchant({ ledgerId, merchantId }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      service.updateMerchant({
        addedAliases: [],
        archivedAliasIds: [],
        preferredAlias: null,
        ledgerId,
        merchantId,
        name: "LIFE",
        note: null,
        siteUrl: null,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(repository.archiveMerchants).not.toHaveBeenCalled();
    expect(repository.updateMerchant).not.toHaveBeenCalled();
  });

  it("Repository 异常保持内部错误，不伪装成权限错误", async () => {
    const ledgerAccessService = createLedgerAccessService({
      getActiveMemberRole: vi
        .fn()
        .mockRejectedValue(
          new RepositoryError("ledger_member_load_failed", "读取失败"),
        ),
    });

    await expect(
      createService(createRepository(), ledgerAccessService).listActiveOptions({
        ledgerId,
      }),
    ).rejects.toMatchObject({ code: "ledger_member_load_failed" });
  });
});

describe("merge merchants #1237", () => {
  const targetId = "00000000-0000-4000-8000-000000001003";
  const otherId = "00000000-0000-4000-8000-000000001004";

  it("合并候选排除自己，写法相近的排前面并带记录笔数", async () => {
    const repository = createRepository({
      listActive: vi.fn().mockResolvedValue({
        merchants: [
          { ...activeMerchant, display_name: "西松屋1", name: "西松屋1" },
          {
            ...activeMerchant,
            display_name: "西友",
            id: otherId,
            name: "西友",
          },
          {
            ...activeMerchant,
            aliases: [
              {
                alias: "にしまつや",
                created_at: "2026-01-01T00:00:00.000Z",
                id: aliasId,
                is_preferred: true,
                merchant_id: targetId,
                sort_order: 0,
              },
            ],
            display_name: "にしまつや",
            id: targetId,
            name: "西松屋",
          },
        ],
        tags: [],
      }),
      listRecordCounts: vi.fn().mockResolvedValue(
        new Map([
          [merchantId, 12],
          [targetId, 38],
        ]),
      ),
    });

    await expect(
      createService(repository).listMergeOptions({ ledgerId, merchantId }),
    ).resolves.toEqual({
      options: [
        expect.objectContaining({
          displayName: "にしまつや",
          id: targetId,
          name: "西松屋",
          recordCount: 38,
          similar: true,
        }),
        expect.objectContaining({
          id: otherId,
          recordCount: 0,
          similar: false,
        }),
      ],
      sourceRecordCount: 12,
    });
  });

  it("被合并商家已不存在时返回 404", async () => {
    await expect(
      createService().listMergeOptions({ ledgerId, merchantId }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("普通成员不能合并", async () => {
    const repository = createRepository();
    const service = createService(
      repository,
      createLedgerAccessService({
        getActiveMemberRole: vi.fn().mockResolvedValue("member"),
      }),
    );
    await expect(
      service.mergeMerchants({
        ledgerId,
        name: "西松屋",
        sourceMerchantId: merchantId,
        targetMerchantId: targetId,
      }),
    ).rejects.toBeInstanceOf(AuthorizationError);
    expect(repository.mergeMerchants).not.toHaveBeenCalled();
  });

  it("任一商家已归档或合并时返回 409", async () => {
    const service = createService(
      createRepository({ mergeMerchants: vi.fn().mockResolvedValue(false) }),
    );
    await expect(
      service.mergeMerchants({
        ledgerId,
        name: "西松屋",
        sourceMerchantId: merchantId,
        targetMerchantId: targetId,
      }),
    ).rejects.toMatchObject({
      code: merchantErrorCodes.merchantMergeFailed,
    });
  });
});

describe("reorder", () => {
  it("校验当前用户的账本管理权限后保存顺序", async () => {
    const repository = createRepository();
    const access = createLedgerAccessService();
    await createService(repository, access).reorder({
      ledgerId,
      merchantIds: [merchantId],
    });
    expect(access.getActiveMemberRole).toHaveBeenCalledWith({
      ledgerId,
      userId,
    });
    expect(repository.reorder).toHaveBeenCalledWith(ledgerId, [merchantId]);
  });
  it.each(["member", null])("拒绝无管理权限或非成员：%s", async (role) => {
    const repository = createRepository();
    const service = createService(
      repository,
      createLedgerAccessService({
        getActiveMemberRole: vi.fn().mockResolvedValue(role),
      }),
    );
    await expect(
      service.reorder({ ledgerId, merchantIds: [merchantId] }),
    ).rejects.toBeInstanceOf(
      role === null ? NotFoundError : AuthorizationError,
    );
    expect(repository.reorder).not.toHaveBeenCalled();
  });
  it("未登录时拒绝排序", async () => {
    const repository = createRepository();
    await expect(
      createService(repository, createLedgerAccessService(), null).reorder({
        ledgerId,
        merchantIds: [merchantId],
      }),
    ).rejects.toBeInstanceOf(AuthenticationError);
    expect(repository.reorder).not.toHaveBeenCalled();
  });
});
