"use server";

import { redirect } from "next/navigation";

import {
  accountResultValues,
  accountsResultHref,
  returnToWithResult,
  routePaths,
} from "config/paths";
import {
  parseArchiveAccountForm,
  parseCreateAccountForm,
  parseUpdateAccountForm,
} from "internal/account/adapter/next/formParser";
import { revalidateAccountMutation } from "internal/account/adapter/next/revalidate";
import {
  accountErrorCodes,
  accountErrorMessages,
  type AccountErrorCode,
} from "internal/account/errors";
import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import {
  createErrorState,
  redirectAfterGuardedSave,
} from "internal/shared/adapter/next/actionState";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { websiteIconErrorMessages } from "internal/shared/websiteIcon/errors";
import {
  downloadEntityAvatarImage,
  uploadEntityAvatarImage,
} from "internal/shared/adapter/next/entityAvatarActions";
import type {
  EntityAvatarImageStateAction,
  WebsiteIconActionState,
} from "types/actions";
import { getFormText } from "utils/formData";
import { AppError } from "internal/shared/errors/appError";
import { getSafeNextPath } from "lib/navigation/safeNextPath";
import type { AccountActionState } from "types/accounts";

async function getAccountService() {
  const dependencies = await createServerRequestDependencies();
  return createRequestContainer(dependencies).account.service;
}

function getValidationErrorState(code: AccountErrorCode): AccountActionState {
  return createErrorState(accountErrorMessages[code]);
}

function getActionErrorState(
  error: unknown,
  fallbackCode: AccountErrorCode,
): AccountActionState {
  if (error instanceof AppError) {
    return createErrorState(error.message);
  }

  console.error("[account] account action failed unexpectedly", {
    errorName: error instanceof Error ? error.name : "unknown",
  });
  return createErrorState(accountErrorMessages[fallbackCode]);
}

export async function createAccount(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const { currentLedger, userId } = await requireCurrentUserAndLedger();
  const parsed = parseCreateAccountForm(formData);
  if (!parsed.ok) {
    return getValidationErrorState(parsed.error);
  }

  let accountId: string;
  try {
    const service = await getAccountService();
    ({ accountId } = await service.create({
      ...parsed.value,
      ledgerId: currentLedger.id,
      userId,
    }));
    revalidateAccountMutation();
    if (formData.get("presentation") === "dialog") {
      const accounts = await service.listTransactionOptionsWithHolders({
        ledgerId: currentLedger.id,
        userId,
      });
      const createdAccount = accounts.find(
        (account) => account.id === accountId,
      );
      return createdAccount
        ? { createdAccount }
        : getValidationErrorState(accountErrorCodes.createFailed);
    }
  } catch (error) {
    return getActionErrorState(error, accountErrorCodes.createFailed);
  }

  // 从记一笔等页面进入时，新增成功后直接返回来源页面。
  const returnTo = getSafeNextPath(formData.get("returnTo"));
  return redirectAfterGuardedSave(
    formData,
    returnTo ?? accountsResultHref(accountResultValues.created),
  );
}

export async function updateAccount(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const { currentLedger, userId } = await requireCurrentUserAndLedger();
  const parsed = parseUpdateAccountForm(formData);
  if (!parsed.ok) {
    return getValidationErrorState(parsed.error);
  }

  try {
    await (
      await getAccountService()
    ).update({
      ...parsed.value,
      ledgerId: currentLedger.id,
      userId,
    });
  } catch (error) {
    return getActionErrorState(error, accountErrorCodes.updateFailed);
  }

  revalidateAccountMutation();
  // 从带筛选的账户列表进来时，保存后回到那个筛选。
  return redirectAfterGuardedSave(
    formData,
    returnToWithResult(
      getSafeNextPath(formData.get("returnTo")),
      routePaths.accounts,
      accountResultValues.updated,
      accountsResultHref(accountResultValues.updated),
    ),
  );
}

export async function archiveAccount(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const { currentLedger, userId } = await requireCurrentUserAndLedger();
  const parsed = parseArchiveAccountForm(formData);
  if (!parsed.ok) {
    return getValidationErrorState(parsed.error);
  }

  try {
    await (
      await getAccountService()
    ).archive({
      accountId: parsed.value.accountId,
      ledgerId: currentLedger.id,
      userId,
    });
  } catch (error) {
    return getActionErrorState(error, accountErrorCodes.archiveFailed);
  }

  revalidateAccountMutation();
  redirect(accountsResultHref(accountResultValues.archived));
}

export async function fetchAccountIcon(
  _previousState: WebsiteIconActionState,
  formData: FormData,
): Promise<WebsiteIconActionState> {
  const { currentLedger, userId } = await requireCurrentUserAndLedger();
  try {
    const icon = await (
      await getAccountService()
    ).fetchIcon({
      ledgerId: currentLedger.id,
      userId,
      websiteUrl: getFormText(formData, "websiteUrl"),
    });
    return { iconUrl: icon.url, websiteUrl: icon.websiteUrl };
  } catch (error) {
    if (error instanceof AppError) return createErrorState(error.message);
    console.error("[account] icon action failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return createErrorState(websiteIconErrorMessages.fetchFailed);
  }
}

export const uploadAccountAvatarImage: EntityAvatarImageStateAction =
  async function uploadAccountAvatarImage(_previousState, formData) {
    const { currentLedger, userId } = await requireCurrentUserAndLedger();
    const service = await getAccountService();
    return uploadEntityAvatarImage(formData, "account", (image) =>
      service.uploadAvatarImage({
        ...image,
        ledgerId: currentLedger.id,
        userId,
      }),
    );
  };

export const downloadAccountAvatarImage: EntityAvatarImageStateAction =
  async function downloadAccountAvatarImage(_previousState, formData) {
    const { currentLedger, userId } = await requireCurrentUserAndLedger();
    const service = await getAccountService();
    return downloadEntityAvatarImage(formData, "account", (imageUrl) =>
      service.downloadAvatarImage({
        imageUrl,
        ledgerId: currentLedger.id,
        userId,
      }),
    );
  };
