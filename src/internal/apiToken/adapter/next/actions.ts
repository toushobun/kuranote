"use server";

import { z } from "zod";

import { translate } from "i18n/translate";
import { revalidateApiTokenMutation } from "internal/apiToken/adapter/next/revalidate";
import type { CreatedApiToken } from "internal/apiToken/entity/apiToken";
import { apiTokenNameMaxLength } from "internal/apiToken/errors";
import { createApiTokenRequestSchema } from "internal/apiToken/schema";
import { createRequestContainer } from "internal/container";
import { createErrorState } from "internal/shared/adapter/next/actionState";
import { requireAuthenticatedUserId } from "internal/shared/auth/authContext";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { AppError } from "internal/shared/errors/appError";
import type { ActionState } from "types/actions";

export type CreateApiTokenActionState = ActionState & {
  token?: CreatedApiToken;
};

async function getApiTokenService() {
  const dependencies = await createServerRequestDependencies();
  const userId = requireAuthenticatedUserId(dependencies.auth);
  return createRequestContainer(dependencies).apiToken.createService(userId);
}

function failure(operation: string, error: unknown, fallback: string) {
  if (error instanceof AppError) return createErrorState(error.message);
  console.error(`[apiToken] ${operation} failed unexpectedly`, {
    errorName: error instanceof Error ? error.name : "unknown",
  });
  return createErrorState(fallback);
}

/** 生成令牌；成功时返回只显示一次的令牌原文。 */
export async function createApiToken(
  input: unknown,
): Promise<CreateApiTokenActionState> {
  const parsed = createApiTokenRequestSchema.safeParse(input);
  if (!parsed.success) {
    return createErrorState(
      parsed.error.issues.some((issue) => issue.path[0] === "name")
        ? translate("apiToken.errors.nameInvalid", {
            max: String(apiTokenNameMaxLength),
          })
        : translate("apiToken.errors.createFailed"),
    );
  }
  try {
    const token = await (await getApiTokenService()).create(parsed.data);
    revalidateApiTokenMutation();
    return { token };
  } catch (error) {
    return failure("create", error, translate("apiToken.errors.createFailed"));
  }
}

export async function revokeApiToken(tokenId: string): Promise<ActionState> {
  if (!z.string().uuid().safeParse(tokenId).success) {
    return createErrorState(translate("apiToken.errors.notFound"));
  }
  try {
    await (await getApiTokenService()).revoke(tokenId);
  } catch (error) {
    return failure("revoke", error, translate("apiToken.errors.revokeFailed"));
  }
  revalidateApiTokenMutation();
  return { success: "ok" };
}
