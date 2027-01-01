import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import type { BatchArchiveSummary } from "internal/shared/entity/batchArchive";
import { canManageMasterData } from "internal/ledger";
import {
  requireActiveLedgerMemberRole,
  type LedgerAccessService,
} from "internal/ledger";
import type {
  MerchantEntryOptions,
  MerchantSummary,
} from "internal/merchant/entity/merchantSummary";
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
import {
  getMerchantErrorMessage,
  merchantErrorCodes,
} from "internal/merchant/errors";
import type {
  CreateMerchantInput,
  MerchantData,
  MerchantRepository,
  MerchantTagData,
  UpdateMerchantInput,
} from "internal/merchant/repository/merchantRepository";
import {
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { CurrentLedgerRole } from "internal/ledger";
import type { Logger } from "internal/shared/logging/logger";
import {
  filterMerchantsByKeyword,
  getMerchantSearchTexts,
  hasSimilarMerchantName,
} from "utils/merchants";
import type { MerchantMergeOptions } from "internal/merchant/entity/merchantMergeOptions";
import { merchantUntaggedFilterId } from "internal/merchant/entity/merchantSummary";

export type MerchantListResult = {
  canManageMerchants: boolean;
  merchants: MerchantData[];
  selectedTag: MerchantTagData | null;
  tagFilterError: string | null;
  tags: MerchantTagData[];
  /** 没有任何商家分类的商家数（筛选「其他」用，#1250）。 */
  untaggedCount: number;
  /** 当前筛选的是「其他」。 */
  untaggedSelected: boolean;
};

export type MerchantLedgerInput = { ledgerId: string };
export type MerchantListInput = MerchantLedgerInput & {
  keyword: string;
  tagId?: string | null;
};
export type CreateMerchantServiceInput = Omit<
  CreateMerchantInput,
  "iconUrl" | "userId"
> & { previewIconUrl?: string | null };
export type UpdateMerchantServiceInput = Omit<
  UpdateMerchantInput,
  "iconUrl" | "userId"
> & { previewIconUrl?: string | null };
export type ArchiveMerchantServiceInput = MerchantLedgerInput & {
  merchantId: string;
};
export type ArchiveMerchantsServiceInput = MerchantLedgerInput & {
  merchantIds: string[];
};
export type MergeMerchantsServiceInput = MerchantLedgerInput & {
  name: string;
  sourceMerchantId: string;
  targetMerchantId: string;
};
export type MerchantIconInput = MerchantLedgerInput & { websiteUrl: string };
export type MerchantTagServiceInput = MerchantLedgerInput & { tagId: string };
export type CreateMerchantTagServiceInput = MerchantLedgerInput & {
  icon: string;
  name: string;
};
export type UpdateMerchantTagServiceInput = CreateMerchantTagServiceInput & {
  tagId: string;
};

/** Transaction 等其他模块只依赖此窄查询接口，不直接访问 Merchant Repository。 */
export interface MerchantQueryService {
  findSummariesByIds(input: {
    ledgerId: string;
    merchantIds: string[];
  }): Promise<MerchantSummary[]>;
  listActiveOptions(input: MerchantLedgerInput): Promise<MerchantSummary[]>;
  /** 新增记账流程的商家候选，带商家分类（#943）。 */
  listActiveOptionsWithTags(
    input: MerchantLedgerInput,
  ): Promise<MerchantEntryOptions>;
}

export interface MerchantService extends MerchantQueryService {
  archiveMerchant(input: ArchiveMerchantServiceInput): Promise<void>;
  /** 多选删除（#1327）：已经被删除的跳过并计数。 */
  archiveMerchants(
    input: ArchiveMerchantsServiceInput,
  ): Promise<BatchArchiveSummary>;
  archiveTag(input: MerchantTagServiceInput): Promise<void>;
  assertCanManage(input: MerchantLedgerInput): Promise<void>;
  createMerchant(input: CreateMerchantServiceInput): Promise<string>;
  createTag(input: CreateMerchantTagServiceInput): Promise<string>;
  fetchMerchantIcon(input: MerchantIconInput): Promise<WebsiteIcon>;
  /** 头像图片网址：下载原图交给浏览器压缩。 */
  downloadAvatarImage(
    input: MerchantLedgerInput & { imageUrl: string },
  ): Promise<FetchedImage>;
  /** 保存浏览器压缩好的头像图片，返回地址。 */
  uploadAvatarImage(
    input: MerchantLedgerInput & { bytes: Uint8Array; contentType: string },
  ): Promise<string>;
  getMerchant(input: ArchiveMerchantServiceInput): Promise<MerchantData>;
  /** 商家消费详情页（#1502）：成员都能看，另带能否编辑。 */
  getMerchantProfile(
    input: ArchiveMerchantServiceInput,
  ): Promise<{ canManageMerchants: boolean; merchant: MerchantData }>;
  list(input: MerchantListInput): Promise<MerchantListResult>;
  /** 账本里的合并候选；预设商家候选由 MerchantPresetService 补上。 */
  listMergeOptions(
    input: ArchiveMerchantServiceInput,
  ): Promise<Omit<MerchantMergeOptions, "presets">>;
  listTags(input: MerchantLedgerInput): Promise<MerchantTagData[]>;
  mergeMerchants(input: MergeMerchantsServiceInput): Promise<void>;
  reorder(
    input: MerchantLedgerInput & { merchantIds: string[] },
  ): Promise<void>;
  reorderTags(input: MerchantLedgerInput & { tagIds: string[] }): Promise<void>;
  updateMerchant(input: UpdateMerchantServiceInput): Promise<void>;
  updateTag(input: UpdateMerchantTagServiceInput): Promise<void>;
}

type MerchantServiceDependencies = {
  currentUserId: string | null;
  ledgerAccessService: LedgerAccessService;
  merchantRepository: MerchantRepository;
  merchantIconService?: Pick<WebsiteIconService, "fetchIcon">;
  entityAvatarService?: EntityAvatarService;
  logger: Logger;
};

function permissionError(): AuthorizationError {
  return new AuthorizationError(
    merchantErrorCodes.permissionDenied,
    getMerchantErrorMessage(merchantErrorCodes.permissionDenied),
  );
}

function conflictError(
  code:
    | typeof merchantErrorCodes.archiveFailed
    | typeof merchantErrorCodes.merchantMergeFailed
    | typeof merchantErrorCodes.merchantTagArchiveFailed
    | typeof merchantErrorCodes.merchantTagUpdateFailed
    | typeof merchantErrorCodes.updateFailed,
): ConflictError {
  return new ConflictError(code, getMerchantErrorMessage(code));
}

/**
 * Merchant UseCase。成员资格、账本状态与管理权限均在 Service 独立校验，
 * 不依赖 Router middleware；SSR 与 Server Action 会直接调用这些方法。
 */
export function createMerchantService({
  currentUserId,
  ledgerAccessService,
  logger,
  merchantIconService = createWebsiteIconService(),
  entityAvatarService = createEntityAvatarService(),
  merchantRepository,
}: MerchantServiceDependencies): MerchantService {
  function requireUserId(): string {
    if (!currentUserId) {
      throw new AuthenticationError(
        "auth_required",
        sharedErrorMessages.authRequired,
      );
    }
    return currentUserId;
  }

  async function requireLedgerRole(
    ledgerId: string,
    manage: boolean,
  ): Promise<{ role: CurrentLedgerRole; userId: string }> {
    const userId = requireUserId();
    const role = await requireActiveLedgerMemberRole(ledgerAccessService, {
      ledgerId,
      userId,
    });
    if (manage && !canManageMasterData(role)) throw permissionError();

    return { role, userId };
  }

  async function requireActiveMerchant(
    ledgerId: string,
    merchantId: string,
  ): Promise<void> {
    if (!(await merchantRepository.findActiveMerchant(ledgerId, merchantId))) {
      throw new NotFoundError(
        merchantErrorCodes.merchantInvalid,
        getMerchantErrorMessage(merchantErrorCodes.merchantInvalid),
      );
    }
  }

  async function listMerchants({
    keyword,
    ledgerId,
    tagId,
  }: MerchantListInput): Promise<MerchantListResult> {
    const { role } = await requireLedgerRole(ledgerId, false);
    const { merchants: allMerchants, tags } =
      await merchantRepository.listActive(ledgerId);
    const tagById = new Map(tags.map((tag) => [tag.id, tag]));
    const keywordFiltered = filterMerchantsByKeyword(allMerchants, keyword);
    const isUntagged = (merchant: MerchantData) => merchant.tags.length === 0;
    const untaggedSelected = tagId === merchantUntaggedFilterId;
    const selectedTag =
      tagId && !untaggedSelected ? (tagById.get(tagId) ?? null) : null;
    const tagFilterError =
      tagId && !untaggedSelected && !selectedTag
        ? getMerchantErrorMessage(merchantErrorCodes.merchantTagInvalid)
        : null;
    return {
      canManageMerchants: canManageMasterData(role),
      merchants: untaggedSelected
        ? keywordFiltered.filter(isUntagged)
        : tagId
          ? selectedTag
            ? keywordFiltered.filter((merchant) =>
                merchant.tags.some((tag) => tag.id === selectedTag.id),
              )
            : []
          : keywordFiltered,
      selectedTag,
      tagFilterError,
      tags,
      untaggedCount: allMerchants.filter(isUntagged).length,
      untaggedSelected,
    };
  }

  async function requireActiveTags(
    ledgerId: string,
    tagIds: string[],
  ): Promise<void> {
    if (tagIds.length === 0) return;
    const activeIds = new Set(
      await merchantRepository.listActiveTagIds(ledgerId),
    );
    if (tagIds.some((tagId) => !activeIds.has(tagId))) {
      throw new ValidationError(
        merchantErrorCodes.merchantTagInvalid,
        getMerchantErrorMessage(merchantErrorCodes.merchantTagInvalid),
      );
    }
  }

  async function requireActiveTag(ledgerId: string, tagId: string) {
    const tag = await merchantRepository.findActiveTag(ledgerId, tagId);
    if (!tag) {
      throw new ValidationError(
        merchantErrorCodes.merchantTagInvalid,
        getMerchantErrorMessage(merchantErrorCodes.merchantTagInvalid),
      );
    }
    return tag;
  }

  async function fetchIconOrNull(
    ledgerId: string,
    websiteUrl: string,
  ): Promise<WebsiteIcon | null> {
    try {
      return await merchantIconService.fetchIcon(websiteUrl);
    } catch (error) {
      logger.warn("[merchant] failed to fetch icon while saving merchant", {
        errorName: error instanceof Error ? error.name : "unknown",
        ledgerId,
      });
      return null;
    }
  }

  /** 保存时自动获取图标；取到时官网改存实际取到图标的写法（能用时补 www.）。 */
  async function fetchSiteIcon(ledgerId: string, siteUrl: string) {
    const icon = await fetchIconOrNull(ledgerId, siteUrl);
    return icon
      ? { iconUrl: icon.url, siteUrl: icon.websiteUrl }
      : { iconUrl: null, siteUrl };
  }

  return {
    async archiveMerchant({ ledgerId, merchantId }) {
      const { userId } = await requireLedgerRole(ledgerId, true);
      await requireActiveMerchant(ledgerId, merchantId);
      const archivedCount = await merchantRepository.archiveMerchants({
        ledgerId,
        merchantIds: [merchantId],
        userId,
      });
      if (archivedCount !== 1) {
        throw conflictError(merchantErrorCodes.archiveFailed);
      }
    },

    async archiveMerchants({ ledgerId, merchantIds }) {
      const { userId } = await requireLedgerRole(ledgerId, true);
      const deletedCount = await merchantRepository.archiveMerchants({
        ledgerId,
        merchantIds,
        userId,
      });
      return { deletedCount, skippedCount: merchantIds.length - deletedCount };
    },

    async archiveTag({ ledgerId, tagId }) {
      await requireLedgerRole(ledgerId, true);
      await requireActiveTag(ledgerId, tagId);
      if (!(await merchantRepository.archiveTag(ledgerId, tagId))) {
        throw conflictError(merchantErrorCodes.merchantTagArchiveFailed);
      }
    },

    async assertCanManage({ ledgerId }) {
      await requireLedgerRole(ledgerId, true);
    },

    async createMerchant(input) {
      const { userId } = await requireLedgerRole(input.ledgerId, true);
      const tagIds = input.tagIds ?? [];
      await requireActiveTags(input.ledgerId, tagIds);
      const { previewIconUrl, ...merchantInput } = input;
      const previewIcon = resolveEntityAvatarIconUrl({
        ledgerId: input.ledgerId,
        previewIconUrl,
        websiteUrl: input.siteUrl,
      });
      const site =
        input.siteUrl && !previewIcon
          ? await fetchSiteIcon(input.ledgerId, input.siteUrl)
          : { iconUrl: previewIcon, siteUrl: input.siteUrl };
      return merchantRepository.createMerchant({
        ...merchantInput,
        ...site,
        tagIds,
        userId,
      });
    },

    async createTag(input) {
      await requireLedgerRole(input.ledgerId, true);
      return merchantRepository.createTag(input);
    },

    async findSummariesByIds({ ledgerId, merchantIds }) {
      await requireLedgerRole(ledgerId, false);
      return merchantRepository.findSummariesByIds(ledgerId, [
        ...new Set(merchantIds),
      ]);
    },

    async getMerchant({ ledgerId, merchantId }) {
      await requireLedgerRole(ledgerId, true);
      const merchant = await merchantRepository.findActiveMerchantData(
        ledgerId,
        merchantId,
      );
      if (!merchant) {
        throw new NotFoundError(
          merchantErrorCodes.merchantInvalid,
          getMerchantErrorMessage(merchantErrorCodes.merchantInvalid),
        );
      }
      return merchant;
    },

    async fetchMerchantIcon({ ledgerId, websiteUrl }) {
      await requireLedgerRole(ledgerId, true);
      return merchantIconService.fetchIcon(websiteUrl);
    },

    async downloadAvatarImage({ imageUrl, ledgerId }) {
      await requireLedgerRole(ledgerId, true);
      return entityAvatarService.downloadImage(imageUrl);
    },

    async uploadAvatarImage({ bytes, contentType, ledgerId }) {
      await requireLedgerRole(ledgerId, true);
      return entityAvatarService.uploadImage({ bytes, contentType, ledgerId });
    },

    async getMerchantProfile({ ledgerId, merchantId }) {
      const { role } = await requireLedgerRole(ledgerId, false);
      const merchant = await merchantRepository.findActiveMerchantData(
        ledgerId,
        merchantId,
      );
      if (!merchant) {
        throw new NotFoundError(
          merchantErrorCodes.merchantInvalid,
          getMerchantErrorMessage(merchantErrorCodes.merchantInvalid),
        );
      }
      return { canManageMerchants: canManageMasterData(role), merchant };
    },

    async list(input) {
      return listMerchants(input);
    },

    async listActiveOptions({ ledgerId }) {
      await requireLedgerRole(ledgerId, false);
      return merchantRepository.listActiveSummaries(ledgerId);
    },

    async listActiveOptionsWithTags({ ledgerId }) {
      await requireLedgerRole(ledgerId, false);
      return merchantRepository.listActiveSummariesWithTags(ledgerId);
    },

    async listMergeOptions({ ledgerId, merchantId }) {
      await requireLedgerRole(ledgerId, true);
      const [{ merchants }, recordCounts] = await Promise.all([
        merchantRepository.listActive(ledgerId),
        merchantRepository.listRecordCounts(ledgerId),
      ]);
      const source = merchants.find((merchant) => merchant.id === merchantId);
      if (!source) {
        throw new NotFoundError(
          merchantErrorCodes.merchantInvalid,
          getMerchantErrorMessage(merchantErrorCodes.merchantInvalid),
        );
      }
      const namesOf = (merchant: MerchantData) => [
        merchant.name,
        ...merchant.aliases.map((alias) => alias.alias),
      ];
      const sourceNames = namesOf(source);
      const options = merchants
        .filter((merchant) => merchant.id !== merchantId)
        .map((merchant) => ({
          iconUrl: merchant.icon_url,
          id: merchant.id,
          name: merchant.name,
          displayName: merchant.display_name,
          recordCount: recordCounts.get(merchant.id) ?? 0,
          searchTexts: getMerchantSearchTexts(merchant),
          similar: hasSimilarMerchantName(sourceNames, namesOf(merchant)),
        }));
      // 写法相近的排在前面，其余保持商家管理页的顺序。
      return {
        options: [
          ...options.filter((option) => option.similar),
          ...options.filter((option) => !option.similar),
        ],
        sourceRecordCount: recordCounts.get(merchantId) ?? 0,
      };
    },

    async listTags({ ledgerId }) {
      await requireLedgerRole(ledgerId, false);
      return merchantRepository.listActiveTags(ledgerId);
    },

    async mergeMerchants(input) {
      await requireLedgerRole(input.ledgerId, true);
      if (!(await merchantRepository.mergeMerchants(input))) {
        throw conflictError(merchantErrorCodes.merchantMergeFailed);
      }
    },

    async reorder({ ledgerId, merchantIds }) {
      await requireLedgerRole(ledgerId, true);
      await merchantRepository.reorder(ledgerId, merchantIds);
    },

    async reorderTags({ ledgerId, tagIds }) {
      await requireLedgerRole(ledgerId, true);
      await merchantRepository.reorderTags(ledgerId, tagIds);
    },

    async updateMerchant(input) {
      const { userId } = await requireLedgerRole(input.ledgerId, true);
      const currentMerchant = await merchantRepository.findActiveMerchantData(
        input.ledgerId,
        input.merchantId,
      );
      if (!currentMerchant) {
        throw new NotFoundError(
          merchantErrorCodes.merchantInvalid,
          getMerchantErrorMessage(merchantErrorCodes.merchantInvalid),
        );
      }
      const tagIds = input.tagIds ?? [];
      await requireActiveTags(input.ledgerId, tagIds);
      const { previewIconUrl, ...merchantInput } = input;
      const previewIcon = resolveEntityAvatarIconUrl({
        ledgerId: input.ledgerId,
        previewIconUrl,
        websiteUrl: input.siteUrl,
      });
      // 编辑页总会带回头像：传空值表示改用文字图标，网址改了才自动获取网站图标。
      // 没传头像（导入补别名等内部更新、API 省略）时沿用当前仍有效的头像；
      // 网址改了，或当前头像已失效（如旧版 Google 地址）时自动获取网址图标。
      const currentIcon = resolveEntityAvatarIconUrl({
        ledgerId: input.ledgerId,
        previewIconUrl: currentMerchant.icon_url,
        websiteUrl: input.siteUrl,
      });
      const siteChanged = input.siteUrl !== currentMerchant.website_url;
      const keptIcon = previewIconUrl === undefined ? currentIcon : null;
      const shouldFetch =
        previewIconUrl === undefined
          ? siteChanged || currentMerchant.icon_url !== null
          : siteChanged;
      const icon = previewIcon ?? keptIcon;
      const site = icon
        ? { iconUrl: icon, siteUrl: input.siteUrl }
        : input.siteUrl && shouldFetch
          ? await fetchSiteIcon(input.ledgerId, input.siteUrl)
          : { iconUrl: null, siteUrl: input.siteUrl };
      const updated = await merchantRepository.updateMerchant({
        ...merchantInput,
        ...site,
        tagIds,
        userId,
      });
      if (!updated) {
        throw conflictError(merchantErrorCodes.updateFailed);
      }
    },

    async updateTag(input) {
      await requireLedgerRole(input.ledgerId, true);
      await requireActiveTag(input.ledgerId, input.tagId);
      if (!(await merchantRepository.updateTag(input))) {
        throw conflictError(merchantErrorCodes.merchantTagUpdateFailed);
      }
    },
  };
}
