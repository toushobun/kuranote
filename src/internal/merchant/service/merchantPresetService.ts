import {
  buildLedgerSetupMerchantPayload,
  type LedgerSetupService,
} from "internal/ledger";
import type { MerchantMergeOptions } from "internal/merchant/entity/merchantMergeOptions";
import type { MerchantNameCheck } from "internal/merchant/entity/merchantPresetMatch";
import type { MerchantPresetOptions } from "internal/merchant/entity/merchantPresetOptions";
import {
  merchantErrorCodes,
  merchantErrorMessages,
} from "internal/merchant/errors";
import type { MerchantPresetRepository } from "internal/merchant/repository/merchantPresetRepository";
import {
  merchantPresetInputSchema,
  type MerchantPresetInput,
} from "internal/merchant/schema/merchantPreset";
import type {
  ArchiveMerchantServiceInput,
  MergeMerchantsServiceInput,
  MerchantService,
} from "internal/merchant/service/merchantService";
import {
  ConflictError,
  ValidationError,
} from "internal/shared/errors/appError";
import {
  buildMerchantChecklist,
  findMerchantPresetKeyByName,
  getAddedMerchantPresetKeys,
  getMerchantPresetMatchNames,
} from "utils/merchantPresets";
import { hasSimilarMerchantName, normalizeSearchText } from "utils/merchants";
import { buildStoredWebsiteIconUrl } from "utils/websiteIcons";

export type MergeMerchantIntoPresetInput = Omit<
  MergeMerchantsServiceInput,
  "targetMerchantId"
> & { presetKey: string };

export interface MerchantPresetService {
  load(ledgerId: string): Promise<MerchantPresetOptions>;
  add(ledgerId: string, input: MerchantPresetInput): Promise<number>;
  /**
   * 名称与某个预设商家的正式名或别名完全一致（不区分大小写）时，按预设添加这家商家
   * （带图标、官网、别名与商家分类）。返回这家预设商家的全部名称；没有对上时返回 null。
   * 账本里已有这家预设商家时不重复添加，同样返回名称，由调用方找到已有商家。
   */
  addByName(ledgerId: string, name: string): Promise<string[] | null>;
  /** 新增商家时检查名称（#1505）：账本里是否已有同名商家，没有时对上的还没添加的预设商家。 */
  matchByName(ledgerId: string, name: string): Promise<MerchantNameCheck>;
  /** 新增商家页「直接添加」（#1505）：按预设添加一家还没添加的商家，返回新商家 ID。 */
  addByKey(ledgerId: string, key: string): Promise<string>;
  /** 合并商家抽屉的候选：账本里的商家 + 还没添加的预设商家（#1250）。 */
  loadMergeOptions(
    input: ArchiveMerchantServiceInput,
  ): Promise<MerchantMergeOptions>;
  /** 按预设添加商家并把已有商家合并过去，同一事务完成（#1250）。 */
  mergeIntoPreset(input: MergeMerchantIntoPresetInput): Promise<void>;
}

export function createMerchantPresetService({
  merchantService,
  repository,
  templateService,
}: {
  merchantService: Pick<
    MerchantService,
    "assertCanManage" | "getMerchant" | "listActiveOptions" | "listMergeOptions"
  >;
  repository: MerchantPresetRepository;
  templateService: Pick<LedgerSetupService, "getTemplate">;
}): MerchantPresetService {
  async function loadContext(ledgerId: string) {
    await merchantService.assertCanManage({ ledgerId });
    const region = await repository.getRegion(ledgerId);
    const template = templateService.getTemplate(region ?? "jp");
    const existing = await repository.listExistingNames(ledgerId);
    const addedKeys = template
      ? getAddedMerchantPresetKeys(
          template,
          [...existing.names, ...existing.aliases],
          existing.names,
        )
      : [];
    return { region, template, addedKeys, existing };
  }
  function invalidPreset(): never {
    throw new ValidationError(
      merchantErrorCodes.merchantPresetInvalid,
      merchantErrorMessages[merchantErrorCodes.merchantPresetInvalid],
    );
  }
  return {
    async load(ledgerId) {
      const { region, template, addedKeys } = await loadContext(ledgerId);
      return {
        region,
        templateVersion: template?.version ?? null,
        ...(template
          ? buildMerchantChecklist(template)
          : { groups: [], items: [] }),
        addedKeys,
      };
    },
    async add(ledgerId, input) {
      const options = await loadContext(ledgerId);
      const parsed = merchantPresetInputSchema.safeParse(input);
      const { template } = options;
      if (
        !parsed.success ||
        !template ||
        parsed.data.templateVersion !== template.version ||
        parsed.data.selectedKeys.some(
          (key) =>
            !template.merchants.some(
              (merchant) =>
                merchant.key === key &&
                merchant.regions.some((region) =>
                  parsed.data.regions.includes(region),
                ),
            ),
        )
      ) {
        invalidPreset();
      }
      const added = new Set(options.addedKeys);
      const keys = [...new Set(parsed.data.selectedKeys)].filter(
        (key) => !added.has(key),
      );
      return repository.add({
        ledgerId,
        payload: buildLedgerSetupMerchantPayload(keys, template),
      });
    },
    async addByName(ledgerId, name) {
      await merchantService.assertCanManage({ ledgerId });
      const region = await repository.getRegion(ledgerId);
      const template = templateService.getTemplate(region ?? "jp");
      if (!template) return null;
      const key = findMerchantPresetKeyByName(template, region, name);
      if (!key) return null;
      // 已有同名商家时 RPC 会跳过，不修改已有资料。
      await repository.add({
        ledgerId,
        payload: buildLedgerSetupMerchantPayload([key], template),
      });
      return getMerchantPresetMatchNames(template).get(key) ?? [];
    },
    async matchByName(ledgerId, name) {
      const { region, template, addedKeys, existing } =
        await loadContext(ledgerId);
      const normalized = normalizeSearchText(name);
      const exists = [...existing.names, ...existing.aliases].some(
        (value) => normalizeSearchText(value) === normalized,
      );
      if (exists || !template) return { exists, preset: null };
      const key = findMerchantPresetKeyByName(template, region, name);
      const preset = template.merchants.find(
        (merchant) => merchant.key === key,
      );
      if (!preset || addedKeys.includes(preset.key)) {
        return { exists: false, preset: null };
      }
      const tagNameByKey = new Map(
        template.merchantTags.map((tag) => [tag.key, tag.name]),
      );
      return {
        exists: false,
        preset: {
          aliases: preset.aliases.map(({ alias }) => alias),
          iconUrl: buildStoredWebsiteIconUrl(preset.websiteUrl),
          key: preset.key,
          name: preset.name,
          tagNames: preset.tagKeys.flatMap(
            (tagKey) => tagNameByKey.get(tagKey) ?? [],
          ),
          websiteUrl: preset.websiteUrl,
        },
      };
    },
    async addByKey(ledgerId, key) {
      const { template, addedKeys } = await loadContext(ledgerId);
      const preset = template?.merchants.find(
        (merchant) => merchant.key === key,
      );
      if (!template || !preset || addedKeys.includes(key)) invalidPreset();
      await repository.add({
        ledgerId,
        payload: buildLedgerSetupMerchantPayload([key], template),
      });
      const created = (
        await merchantService.listActiveOptions({ ledgerId })
      ).find(
        (merchant) =>
          normalizeSearchText(merchant.name) ===
          normalizeSearchText(preset.name),
      );
      if (!created) invalidPreset();
      return created.id;
    },
    async loadMergeOptions(input) {
      const [source, ledgerOptions, { template, addedKeys }] =
        await Promise.all([
          merchantService.getMerchant(input),
          merchantService.listMergeOptions(input),
          loadContext(input.ledgerId),
        ]);
      const sourceNames = [
        source.name,
        ...source.aliases.map(({ alias }) => alias),
      ];
      const added = new Set(addedKeys);
      const tagNameByKey = new Map(
        (template?.merchantTags ?? []).map(({ key, name }) => [key, name]),
      );
      const presets = (template?.merchants ?? [])
        .filter(({ key }) => !added.has(key))
        .map(({ aliases, key, name, regions, tagKeys, websiteUrl }) => {
          const aliasNames = aliases.map(({ alias }) => alias);
          return {
            iconUrl: buildStoredWebsiteIconUrl(websiteUrl),
            key,
            name,
            regions: [...regions],
            searchTexts: [
              { kind: "formal" as const, text: name },
              ...aliasNames.map((text) => ({ kind: "alias" as const, text })),
            ],
            similar: hasSimilarMerchantName(sourceNames, [name, ...aliasNames]),
            tagNames: tagKeys.flatMap(
              (tagKey) => tagNameByKey.get(tagKey) ?? [],
            ),
          };
        });
      // 写法相近的排在前面，其余保持预设目录的顺序（与账本商家候选一致）。
      return {
        ...ledgerOptions,
        presets: [
          ...presets.filter((preset) => preset.similar),
          ...presets.filter((preset) => !preset.similar),
        ],
      };
    },
    async mergeIntoPreset({ ledgerId, name, presetKey, sourceMerchantId }) {
      const { template, addedKeys } = await loadContext(ledgerId);
      if (
        !template ||
        addedKeys.includes(presetKey) ||
        !template.merchants.some(({ key }) => key === presetKey)
      ) {
        invalidPreset();
      }
      const merged = await repository.mergeIntoPreset({
        ledgerId,
        name,
        payload: buildLedgerSetupMerchantPayload([presetKey], template),
        sourceMerchantId,
      });
      if (!merged) {
        throw new ConflictError(
          merchantErrorCodes.merchantMergeFailed,
          merchantErrorMessages[merchantErrorCodes.merchantMergeFailed],
        );
      }
    },
  };
}
