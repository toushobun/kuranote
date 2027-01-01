"use server";
import {
  downloadEntityAvatarImage,
  uploadEntityAvatarImage,
} from "internal/shared/adapter/next/entityAvatarActions";
import type { EntityAvatarImageStateAction } from "types/actions";

import { parseMerchantPresetForm } from "internal/merchant/schema/merchantPreset";
import type {
  MerchantMergeOptionsLoadAction,
  MerchantPresetLoadAction,
  MerchantPresetMatchAction,
  MerchantPresetStateAction,
} from "types/merchants";

import { redirect } from "next/navigation";

import {
  merchantResultValues,
  merchantsResultHref,
  returnToWithResult,
  routePaths,
} from "config/paths";
import { merchantText } from "config/merchantText";
import { merchantPresetMessages } from "config/merchantPresetMessages";
import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { revalidateMerchantMutation } from "internal/merchant/adapter/next/revalidate";
import {
  getMerchantErrorMessage,
  isMerchantActionErrorCode,
  merchantErrorCodes,
  type MerchantActionErrorCode,
  type MerchantValidationErrorCode,
} from "internal/merchant/errors";
import {
  validateArchiveMerchantForm,
  validateArchiveMerchantTagForm,
  validateCreateMerchantForm,
  validateCreateMerchantTagForm,
  validateFetchMerchantIconForm,
  validateMergeMerchantIntoPresetForm,
  validateMergeMerchantsForm,
  validateReorderMerchantTagsForm,
  validateReorderMerchantsForm,
  validateUpdateMerchantForm,
  validateUpdateMerchantTagForm,
  parseMerchantPresetKey,
} from "internal/merchant/schema";
import {
  createErrorState,
  createSuccessState,
  redirectAfterGuardedSave,
} from "internal/shared/adapter/next/actionState";
import { parseBatchIds } from "internal/shared/schema/batchIds";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { AppError } from "internal/shared/errors/appError";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import { getMerchantSearchTexts } from "utils/merchants";
import type {
  MerchantActionState,
  MerchantIconStateAction,
  MerchantStateAction,
  MerchantTagReorderAction,
  MerchantReorderAction,
  MerchantTagStateAction,
} from "types/merchants";
import type {
  BatchArchiveActionState,
  BatchArchiveSummary,
} from "types/listSelection";

async function getMerchantService() {
  const dependencies = await createServerRequestDependencies();
  return createRequestContainer(dependencies).merchant.service;
}

function validationErrorState(
  error: MerchantValidationErrorCode,
): MerchantActionState {
  return createErrorState(getMerchantErrorMessage(error));
}

function actionErrorState(
  error: unknown,
  fallback: MerchantActionErrorCode,
  action: string,
): MerchantActionState {
  if (error instanceof AppError && isMerchantActionErrorCode(error.code)) {
    return createErrorState(error.message);
  }

  console.error(`[merchant] ${action} action failed unexpectedly`, {
    errorName: error instanceof Error ? error.name : "unknown",
  });
  return createErrorState(getMerchantErrorMessage(fallback));
}

export const createMerchant: MerchantStateAction =
  async function createMerchant(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    // 「直接添加」（#1505）：按预设添加，忽略表单里填的其他资料。
    const presetKey = parseMerchantPresetKey(formData);
    const validation = validateCreateMerchantForm(formData);
    if (!presetKey && !validation.ok)
      return validationErrorState(validation.error);

    let merchantId: string;
    try {
      const service = await getMerchantService();
      if (presetKey) {
        const dependencies = await createServerRequestDependencies();
        merchantId = await createRequestContainer(
          dependencies,
        ).merchant.presetService.addByKey(currentLedger.id, presetKey);
      } else if (validation.ok) {
        merchantId = await service.createMerchant({
          ledgerId: currentLedger.id,
          ...validation.value,
        });
      } else {
        return validationErrorState(validation.error);
      }
      revalidateMerchantMutation();
      if (formData.get("presentation") === "dialog") {
        const merchant = await service.getMerchant({
          ledgerId: currentLedger.id,
          merchantId,
        });
        return {
          createdMerchant: {
            id: merchant.id,
            name: merchant.display_name,
            icon_url: merchant.icon_url,
            hasTransactions: false,
            searchTexts: getMerchantSearchTexts(merchant),
            tags: merchant.tags,
          },
        };
      }
    } catch (error) {
      return actionErrorState(error, merchantErrorCodes.createFailed, "create");
    }

    // 从记一笔等页面进入时，新增成功后直接返回来源页面。
    const returnTo = getSafeNextPath(formData.get("returnTo"));
    return redirectAfterGuardedSave(
      formData,
      returnTo ?? merchantsResultHref(merchantResultValues.created),
    );
  };

export const fetchMerchantIcon: MerchantIconStateAction =
  async function fetchMerchantIcon(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const validation = validateFetchMerchantIconForm(formData);
    if (!validation.ok) return validationErrorState(validation.error);

    try {
      const service = await getMerchantService();
      const icon = await service.fetchMerchantIcon({
        ledgerId: currentLedger.id,
        websiteUrl: validation.value.websiteUrl,
      });
      return { iconUrl: icon.url, websiteUrl: icon.websiteUrl };
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.merchantIconFetchFailed,
        "fetch icon",
      );
    }
  };

export const uploadMerchantAvatarImage: EntityAvatarImageStateAction =
  async function uploadMerchantAvatarImage(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const service = await getMerchantService();
    return uploadEntityAvatarImage(formData, "merchant", (image) =>
      service.uploadAvatarImage({ ...image, ledgerId: currentLedger.id }),
    );
  };

export const downloadMerchantAvatarImage: EntityAvatarImageStateAction =
  async function downloadMerchantAvatarImage(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const service = await getMerchantService();
    return downloadEntityAvatarImage(formData, "merchant", (imageUrl) =>
      service.downloadAvatarImage({ imageUrl, ledgerId: currentLedger.id }),
    );
  };

export const updateMerchant: MerchantStateAction =
  async function updateMerchant(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const validation = validateUpdateMerchantForm(formData);
    if (!validation.ok) return validationErrorState(validation.error);

    try {
      await (
        await getMerchantService()
      ).updateMerchant({
        ledgerId: currentLedger.id,
        ...validation.value,
      });
    } catch (error) {
      return actionErrorState(error, merchantErrorCodes.updateFailed, "update");
    }

    if (formData.get("presentation") === "dialog") {
      revalidateMerchantMutation(validation.value.merchantId);
      return createSuccessState(merchantText.saveSuccess);
    }
    revalidateMerchantMutation(validation.value.merchantId);
    // 从商家详情页进来时（#1502）保存后回到详情页；从搜索结果进来时回到搜索结果。
    return redirectAfterGuardedSave(
      formData,
      returnToWithResult(
        getSafeNextPath(formData.get("returnTo")),
        routePaths.merchants,
        merchantResultValues.updated,
        merchantsResultHref(merchantResultValues.updated),
      ),
    );
  };

export const archiveMerchant: MerchantStateAction =
  async function archiveMerchant(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const validation = validateArchiveMerchantForm(formData);
    if (!validation.ok) return validationErrorState(validation.error);

    try {
      await (
        await getMerchantService()
      ).archiveMerchant({
        ledgerId: currentLedger.id,
        merchantId: validation.value.merchantId,
      });
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.archiveFailed,
        "archive",
      );
    }

    revalidateMerchantMutation();
    redirect(merchantsResultHref(merchantResultValues.archived));
  };

/** 商家管理多选删除（#1327）：留在原页面，列表随缓存失效刷新。 */
export async function archiveMerchants(
  merchantIds: string[],
): Promise<BatchArchiveActionState> {
  const { currentLedger } = await requireCurrentUserAndLedger();
  const validation = parseBatchIds(
    merchantIds,
    merchantErrorCodes.merchantInvalid,
  );
  if (!validation.ok) return validationErrorState(validation.error);

  let summary: BatchArchiveSummary;
  try {
    summary = await (
      await getMerchantService()
    ).archiveMerchants({
      ledgerId: currentLedger.id,
      merchantIds: validation.value,
    });
  } catch (error) {
    return actionErrorState(
      error,
      merchantErrorCodes.archiveFailed,
      "archive merchants",
    );
  }

  if (summary.deletedCount > 0) revalidateMerchantMutation();
  return { summary, successKey: crypto.randomUUID() };
}

/** 合并到账本里的商家，或（表单带 presetKey 时）先按预设添加再合并（#1250）。 */
export const mergeMerchants: MerchantStateAction =
  async function mergeMerchants(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const intoPreset = formData.has("presetKey");
    const validation = intoPreset
      ? validateMergeMerchantIntoPresetForm(formData)
      : validateMergeMerchantsForm(formData);
    if (!validation.ok) return validationErrorState(validation.error);

    try {
      const dependencies = await createServerRequestDependencies();
      const container = createRequestContainer(dependencies).merchant;
      const ledgerId = currentLedger.id;
      if ("presetKey" in validation.value) {
        await container.presetService.mergeIntoPreset({
          ledgerId,
          ...validation.value,
        });
      } else {
        await container.service.mergeMerchants({
          ledgerId,
          ...validation.value,
        });
      }
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.merchantMergeFailed,
        "merge",
      );
    }

    revalidateMerchantMutation();
    redirect(merchantsResultHref(merchantResultValues.merged));
  };

/** 打开「与哪个商家合并」抽屉时才读取候选（含预设商家）与记录笔数。 */
export const loadMerchantMergeOptions: MerchantMergeOptionsLoadAction =
  async function loadMerchantMergeOptions(merchantId) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    try {
      const dependencies = await createServerRequestDependencies();
      const mergeOptions = await createRequestContainer(
        dependencies,
      ).merchant.presetService.loadMergeOptions({
        ledgerId: currentLedger.id,
        merchantId,
      });
      return { mergeOptions };
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.merchantMergeOptionsLoadFailed,
        "load merge options",
      );
    }
  };

export const createMerchantTag: MerchantTagStateAction =
  async function createMerchantTag(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const validation = validateCreateMerchantTagForm(formData);
    if (!validation.ok) return validationErrorState(validation.error);
    try {
      await (
        await getMerchantService()
      ).createTag({
        ledgerId: currentLedger.id,
        ...validation.value,
      });
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.merchantTagCreateFailed,
        "create tag",
      );
    }
    revalidateMerchantMutation();
    return createSuccessState(merchantText.categoryCreateSuccess);
  };

export const updateMerchantTag: MerchantTagStateAction =
  async function updateMerchantTag(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const validation = validateUpdateMerchantTagForm(formData);
    if (!validation.ok) return validationErrorState(validation.error);
    try {
      await (
        await getMerchantService()
      ).updateTag({
        ledgerId: currentLedger.id,
        ...validation.value,
      });
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.merchantTagUpdateFailed,
        "update tag",
      );
    }
    revalidateMerchantMutation();
    return createSuccessState(merchantText.saveSuccess);
  };

export const archiveMerchantTag: MerchantTagStateAction =
  async function archiveMerchantTag(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const validation = validateArchiveMerchantTagForm(formData);
    if (!validation.ok) return validationErrorState(validation.error);
    try {
      await (
        await getMerchantService()
      ).archiveTag({
        ledgerId: currentLedger.id,
        tagId: validation.value.tagId,
      });
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.merchantTagArchiveFailed,
        "archive tag",
      );
    }
    revalidateMerchantMutation();
    return createSuccessState(merchantText.archiveSuccess);
  };

export const reorderMerchantTags: MerchantTagReorderAction =
  async function reorderMerchantTags(formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const validation = validateReorderMerchantTagsForm(formData);
    if (!validation.ok) return validationErrorState(validation.error);
    try {
      await (
        await getMerchantService()
      ).reorderTags({
        ledgerId: currentLedger.id,
        tagIds: validation.value.tagIds,
      });
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.merchantTagReorderFailed,
        "reorder tags",
      );
    }
    revalidateMerchantMutation();
    return {};
  };

export const reorderMerchants: MerchantReorderAction =
  async function reorderMerchants(formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const validation = validateReorderMerchantsForm(formData);
    if (!validation.ok) return validationErrorState(validation.error);
    try {
      await (
        await getMerchantService()
      ).reorder({
        ledgerId: currentLedger.id,
        merchantIds: validation.value.merchantIds,
      });
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.merchantReorderFailed,
        "reorder merchants",
      );
    }
    revalidateMerchantMutation();
    return {};
  };

export const addMerchantPresets: MerchantPresetStateAction =
  async function addMerchantPresets(_previousState, formData) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const input = parseMerchantPresetForm(formData);
    if (!input)
      return validationErrorState(merchantErrorCodes.merchantPresetInvalid);
    let count: number;
    try {
      const dependencies = await createServerRequestDependencies();
      count = await createRequestContainer(
        dependencies,
      ).merchant.presetService.add(currentLedger.id, input);
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.merchantPresetAddFailed,
        "add presets",
      );
    }
    revalidateMerchantMutation();
    // 同页弹层不依赖 redirect 重新挂载；由客户端关闭并刷新商家选项。
    if (formData.get("presentation") === "dialog")
      return { success: merchantPresetMessages.success(count) };
    // 商家管理页保留原有的结果页跳转。
    redirect(merchantsResultHref(merchantResultValues.presetsAdded, count));
  };

/** 打开预设弹框时才读取，不向客户端发送完整模板。 */
export const loadMerchantPresets: MerchantPresetLoadAction =
  async function loadMerchantPresets() {
    const { currentLedger } = await requireCurrentUserAndLedger();
    try {
      const dependencies = await createServerRequestDependencies();
      const options = await createRequestContainer(
        dependencies,
      ).merchant.presetService.load(currentLedger.id);
      return { options };
    } catch (error) {
      return actionErrorState(
        error,
        merchantErrorCodes.merchantPresetLoadFailed,
        "load presets",
      );
    }
  };

/** 新增商家页边输入边检查名称：是否已存在、是否对上还没添加的预设商家（#1505）。 */
export const matchMerchantPreset: MerchantPresetMatchAction =
  async function matchMerchantPreset(name) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    try {
      const dependencies = await createServerRequestDependencies();
      return await createRequestContainer(
        dependencies,
      ).merchant.presetService.matchByName(currentLedger.id, name);
    } catch {
      // 只是提醒，读不到时不打扰填写。
      return null;
    }
  };
