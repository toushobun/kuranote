import { translate } from "i18n/translate";
import type { z } from "@hono/zod-openapi";

import { revalidateApiTokenMutation } from "internal/apiToken/adapter/next/revalidate";
import { apiTokenErrorCodes } from "internal/apiToken/errors";
import type {
  apiTokenIdParamsSchema,
  createApiTokenRequestSchema,
} from "internal/apiToken/schema";
import { requireAuthenticatedUserId } from "internal/shared/auth/authContext";
import { AuthenticationError } from "internal/shared/errors/appError";
import { requireAccessibleLedger } from "internal/shared/http/accessibleLedger";
import type { ControllerContext } from "internal/shared/http/controllerContext";

type CreateRequest = z.infer<typeof createApiTokenRequestSchema>;
type TokenParams = z.infer<typeof apiTokenIdParamsSchema>;

function getService(c: ControllerContext<object>) {
  const userId = requireAuthenticatedUserId(c.get("requestDependencies").auth);
  return c.get("container").apiToken.createService(userId);
}

export const listApiTokensHandler = async (c: ControllerContext) => {
  return c.json({ tokens: await getService(c).list() }, 200);
};

export const createApiTokenHandler = async (
  c: ControllerContext<{ json: CreateRequest }>,
) => {
  const created = await getService(c).create(c.req.valid("json"));
  revalidateApiTokenMutation();
  return c.json(created, 201);
};

export const revokeApiTokenHandler = async (
  c: ControllerContext<{ param: TokenParams }>,
) => {
  await getService(c).revoke(c.req.valid("param").tokenId);
  revalidateApiTokenMutation();
  return c.json({ ok: true as const }, 200);
};

/** 外部程序先读这个接口，得知令牌对应的账本与权限。 */
export const getCurrentApiTokenHandler = async (c: ControllerContext) => {
  const auth = c.get("requestDependencies").auth;
  if (!auth.isAuthenticated || !auth.apiToken) {
    throw new AuthenticationError(
      apiTokenErrorCodes.tokenRequired,
      translate("apiToken.errors.tokenRequired"),
    );
  }
  const { currentLedger } = await requireAccessibleLedger(
    c,
    auth.apiToken.ledgerId,
  );
  return c.json(
    {
      canWrite: auth.apiToken.canWrite,
      ledgerId: currentLedger.id,
      ledgerName: currentLedger.name,
    },
    200,
  );
};
