import {
  defaultMerchantTagIcon,
  merchantTagIconOptions,
} from "config/merchantTagIcons";
import { matchKuraItemIconByName } from "utils/kuraItemIconMatch";
import type { MerchantData } from "internal/merchant/repository/merchantRepository";
import type { MerchantPresetService } from "internal/merchant/service/merchantPresetService";
import type { MerchantService } from "internal/merchant/service/merchantService";
import { normalizeSearchText } from "utils/merchants";

export type MerchantImportEntry = {
  id: string;
  matchNames: string[];
  tagIds: string[];
};

export type MerchantImportTag = {
  id: string;
  name: string;
};

export type MerchantImportContext = {
  merchants: MerchantImportEntry[];
  tags: MerchantImportTag[];
};

export interface MerchantImportService {
  /** 给商家追加别名（已有的写法由调用方排除）；其他资料不变。 */
  addAliases(input: {
    aliases: string[];
    ledgerId: string;
    merchantId: string;
  }): Promise<void>;
  addTag(input: {
    ledgerId: string;
    merchantId: string;
    tagId: string;
  }): Promise<void>;
  /**
   * 名称对上预设商家（正式名或别名完全一致）时按预设添加，返回这家商家；
   * 账本里已有这家预设商家时返回已有的那家。没对上预设时返回 null。
   * 预设可能顺带新建商家分类，一并返回最新的商家分类。
   */
  addPresetMerchant(input: { ledgerId: string; name: string }): Promise<{
    merchant: MerchantImportEntry;
    tags: MerchantImportTag[];
  } | null>;
  createMerchant(input: {
    ledgerId: string;
    name: string;
    tagIds: string[];
  }): Promise<{ merchantId: string }>;
  createTag(input: {
    ledgerId: string;
    name: string;
  }): Promise<{ tagId: string }>;
  loadContext(input: { ledgerId: string }): Promise<MerchantImportContext>;
}

function toImportEntry(merchant: MerchantData): MerchantImportEntry {
  return {
    id: merchant.id,
    matchNames: [
      merchant.name,
      merchant.display_name,
      ...merchant.aliases.map((alias) => alias.alias),
    ].filter((name, index, names) => names.indexOf(name) === index),
    tagIds: merchant.tags.map((tag) => tag.id),
  };
}

/** 数据导入模块只依赖这一层窄接口，不直接接触 Merchant Repository。 */
export function createMerchantImportService(
  service: MerchantService,
  presetService: Pick<MerchantPresetService, "addByName">,
): MerchantImportService {
  async function loadContext({
    ledgerId,
  }: {
    ledgerId: string;
  }): Promise<MerchantImportContext> {
    const { merchants, tags } = await service.list({ keyword: "", ledgerId });
    return {
      merchants: merchants.map(toImportEntry),
      tags: tags.map((tag) => ({ id: tag.id, name: tag.name })),
    };
  }

  /** 保持商家现有资料，只追加别名或分类。 */
  async function updateKeepingDetails(
    ledgerId: string,
    merchantId: string,
    change: (merchant: MerchantData) => {
      addedAliases?: string[];
      tagIds?: string[];
    } | null,
  ) {
    const merchant = await service.getMerchant({ ledgerId, merchantId });
    const patch = change(merchant);
    if (!patch) return;
    await service.updateMerchant({
      addedAliases: patch.addedAliases ?? [],
      archivedAliasIds: [],
      preferredAlias:
        merchant.aliases.find((alias) => alias.is_preferred)?.alias ?? null,
      ledgerId,
      merchantId,
      name: merchant.name,
      note: merchant.note,
      previewIconUrl: null,
      siteUrl: merchant.website_url,
      tagIds: patch.tagIds ?? merchant.tags.map((tag) => tag.id),
    });
  }

  return {
    async addAliases({ aliases, ledgerId, merchantId }) {
      await updateKeepingDetails(ledgerId, merchantId, (merchant) => {
        const known = new Set(
          [merchant.name, ...merchant.aliases.map((alias) => alias.alias)].map(
            (name) => name.toLowerCase(),
          ),
        );
        const addedAliases = [
          ...new Map(
            aliases
              .filter((alias) => !known.has(alias.toLowerCase()))
              .map((alias) => [alias.toLowerCase(), alias]),
          ).values(),
        ];
        return addedAliases.length > 0 ? { addedAliases } : null;
      });
    },

    async addTag({ ledgerId, merchantId, tagId }) {
      await updateKeepingDetails(ledgerId, merchantId, (merchant) =>
        merchant.tags.some((tag) => tag.id === tagId)
          ? null
          : { tagIds: [...merchant.tags.map((tag) => tag.id), tagId] },
      );
    },

    async addPresetMerchant({ ledgerId, name }) {
      const presetNames = await presetService.addByName(ledgerId, name);
      if (!presetNames) return null;
      const names = new Set(presetNames.map(normalizeSearchText));
      const { merchants, tags } = await loadContext({ ledgerId });
      const merchant = merchants.find((candidate) =>
        candidate.matchNames.some((value) =>
          names.has(normalizeSearchText(value)),
        ),
      );
      return merchant ? { merchant, tags } : null;
    },

    async createMerchant({ ledgerId, name, tagIds }) {
      const merchantId = await service.createMerchant({
        ledgerId,
        name,
        note: null,
        previewIconUrl: null,
        siteUrl: null,
        tagIds,
      });
      return { merchantId };
    },

    async createTag({ ledgerId, name }) {
      const tagId = await service.createTag({
        icon: matchKuraItemIconByName(
          name,
          merchantTagIconOptions,
          defaultMerchantTagIcon,
        ),
        ledgerId,
        name,
      });
      return { tagId };
    },

    loadContext,
  };
}
