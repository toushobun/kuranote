import {
  buildLedgerSetupMerchantPayload,
  type LedgerSetupService,
} from "internal/ledger";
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
import type { MerchantService } from "internal/merchant/service/merchantService";
import { ValidationError } from "internal/shared/errors/appError";
import {
  buildMerchantChecklist,
  getAddedMerchantPresetKeys,
  getMerchantPresetMatchNames,
} from "utils/merchantPresets";
import { normalizeSearchText } from "utils/merchants";

export interface MerchantPresetService {
  load(ledgerId: string): Promise<MerchantPresetOptions>;
  add(ledgerId: string, input: MerchantPresetInput): Promise<number>;
  /**
   * 名称与某个预设商家的正式名或别名完全一致（不区分大小写）时，按预设添加这家商家
   * （带图标、官网、别名与商家分类）。返回这家预设商家的全部名称；没有对上时返回 null。
   * 账本里已有这家预设商家时不重复添加，同样返回名称，由调用方找到已有商家。
   */
  addByName(ledgerId: string, name: string): Promise<string[] | null>;
}

export function createMerchantPresetService({
  merchantService,
  repository,
  templateService,
}: {
  merchantService: Pick<MerchantService, "assertCanManage">;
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
        throw new ValidationError(
          merchantErrorCodes.merchantPresetInvalid,
          merchantErrorMessages[merchantErrorCodes.merchantPresetInvalid],
        );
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
      const match = [...getMerchantPresetMatchNames(template)].find(
        ([, names]) =>
          names.some((value) => normalizeSearchText(value) === normalized),
      );
      if (!match) return null;
      const [key, names] = match;
      // 已有同名商家时 RPC 会跳过，不修改已有资料。
      await repository.add({
        ledgerId,
        payload: buildLedgerSetupMerchantPayload([key], template),
      });
      return names;
    },
  };
}
