import type { z } from "@hono/zod-openapi";

import { revalidateMerchantMutation } from "internal/merchant/adapter/next/revalidate";
import {
  batchArchiveMerchantsRequestSchema,
  createMerchantRequestSchema,
  merchantLedgerParamsSchema,
  merchantListQuerySchema,
  merchantParamsSchema,
  merchantPresetMatchQuerySchema,
  merchantPresetParamsSchema,
  updateMerchantRequestSchema,
} from "internal/merchant/schema";
import { requireAuthenticatedUserId } from "internal/shared/auth/authContext";
import type { ControllerContext } from "internal/shared/http/controllerContext";

type MerchantListQuery = z.infer<typeof merchantListQuerySchema>;
type MerchantLedgerParams = z.infer<typeof merchantLedgerParamsSchema>;
type CreateMerchantRequest = z.infer<typeof createMerchantRequestSchema>;
type MerchantParams = z.infer<typeof merchantParamsSchema>;
type UpdateMerchantRequest = z.infer<typeof updateMerchantRequestSchema>;

export const listMerchantsHandler = async (
  c: ControllerContext<{
    param: MerchantLedgerParams;
    query: MerchantListQuery;
  }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const { ledgerId } = c.req.valid("param");
  const { q, tagId } = c.req.valid("query");
  const result = await c.get("container").merchant.service.list({
    keyword: q,
    ledgerId,
    tagId,
  });
  return c.json(result, 200);
};

export const listMerchantOptionsHandler = async (
  c: ControllerContext<{ param: MerchantLedgerParams }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const merchants = await c
    .get("container")
    .merchant.service.listActiveOptions(c.req.valid("param"));
  return c.json({ merchants }, 200);
};

export const createMerchantHandler = async (
  c: ControllerContext<{
    json: CreateMerchantRequest;
    param: MerchantLedgerParams;
  }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  await c.get("container").merchant.service.createMerchant({
    ...c.req.valid("json"),
    ...c.req.valid("param"),
  });
  revalidateMerchantMutation();
  return c.json({ ok: true as const }, 201);
};

export const updateMerchantHandler = async (
  c: ControllerContext<{
    json: UpdateMerchantRequest;
    param: MerchantParams;
  }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  await c.get("container").merchant.service.updateMerchant({
    ...c.req.valid("json"),
    ...c.req.valid("param"),
  });
  revalidateMerchantMutation();
  return c.json({ ok: true as const }, 200);
};

export const archiveMerchantHandler = async (
  c: ControllerContext<{ param: MerchantParams }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  await c
    .get("container")
    .merchant.service.archiveMerchant(c.req.valid("param"));
  revalidateMerchantMutation();
  return c.json({ ok: true as const }, 200);
};

export const batchArchiveMerchantsHandler = async (
  c: ControllerContext<{
    json: z.infer<typeof batchArchiveMerchantsRequestSchema>;
    param: MerchantLedgerParams;
  }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const summary = await c.get("container").merchant.service.archiveMerchants({
    ledgerId: c.req.valid("param").ledgerId,
    merchantIds: [...new Set(c.req.valid("json").merchantIds)],
  });
  if (summary.deletedCount > 0) revalidateMerchantMutation();
  return c.json(summary, 200);
};

export const matchMerchantPresetHandler = async (
  c: ControllerContext<{
    param: MerchantLedgerParams;
    query: z.infer<typeof merchantPresetMatchQuerySchema>;
  }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const preset = await c
    .get("container")
    .merchant.presetService.matchByName(
      c.req.valid("param").ledgerId,
      c.req.valid("query").name,
    );
  return c.json({ preset }, 200);
};

export const createMerchantFromPresetHandler = async (
  c: ControllerContext<{ param: z.infer<typeof merchantPresetParamsSchema> }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const { ledgerId, presetKey } = c.req.valid("param");
  const merchantId = await c
    .get("container")
    .merchant.presetService.addByKey(ledgerId, presetKey);
  revalidateMerchantMutation();
  return c.json({ merchantId }, 201);
};
