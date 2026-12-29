import {
  buildLedgerSetupMerchantPayload,
  type LedgerSetupService,
} from "internal/ledger";
import type { MerchantMergeOptions } from "internal/merchant/entity/merchantMergeOptions";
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
    "assertCanManage" | "getMerchant" | "listMergeOptions"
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
    return { region, template, addedKeys };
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
      const normalized = normalizeSearchText(name);
      // 只认唯一指向一家预设商家的名称，同一个别名属于多家时不猜。
      // 中日拆成两条的同一品牌都对上时，优先账本所在地区的那条。
      const regionByKey = new Map(
        template.merchants.map(({ key, regions }) => [key, regions]),
      );
      const matches = [...getMerchantPresetMatchNames(template)].filter(
        ([, names]) =>
          names.some((value) => normalizeSearchText(value) === normalized),
      );
      const match =
        matches.find(([key]) =>
          regionByKey.get(key)?.includes(region ?? "jp"),
        ) ?? matches[0];
      if (!match) return null;
      const [key, names] = match;
      // 已有同名商家时 RPC 会跳过，不修改已有资料。
      await repository.add({
        ledgerId,
        payload: buildLedgerSetupMerchantPayload([key], template),
      });
      return names;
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
