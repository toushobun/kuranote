import { z } from "zod";

import { createRequestContainer } from "internal/container";
import { getCurrentLedgerOrRedirect } from "internal/ledger/adapter/next/currentLedger";
import { merchantUntaggedFilterId } from "internal/merchant/entity/merchantSummary";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";

export async function loadMerchantsView(input: {
  keyword?: string;
  tagId?: string;
}) {
  const [currentLedger, dependencies] = await Promise.all([
    getCurrentLedgerOrRedirect(),
    createServerRequestDependencies(),
  ]);
  const validTagId = z
    .union([z.literal(merchantUntaggedFilterId), z.string().uuid()])
    .safeParse(input.tagId);
  const view = await createRequestContainer(dependencies).merchant.service.list(
    {
      keyword: input.keyword ?? "",
      ledgerId: currentLedger.id,
      tagId: validTagId.success ? validTagId.data : null,
    },
  );
  return { ...view, ledgerId: currentLedger.id };
}
