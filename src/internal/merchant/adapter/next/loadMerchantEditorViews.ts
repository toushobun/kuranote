import { z } from "zod";
import { notFound } from "next/navigation";

import { createRequestContainer } from "internal/container";
import { getCurrentLedgerOrRedirect } from "internal/ledger/adapter/next/currentLedger";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { NotFoundError } from "internal/shared/errors/appError";

export async function loadMerchantCreateView() {
  const [currentLedger, dependencies] = await Promise.all([
    getCurrentLedgerOrRedirect(),
    createServerRequestDependencies(),
  ]);
  const service = createRequestContainer(dependencies).merchant.service;
  const [, tags] = await Promise.all([
    service.assertCanManage({ ledgerId: currentLedger.id }),
    service.listTags({ ledgerId: currentLedger.id }),
  ]);

  return { ledgerId: currentLedger.id, tags };
}

export async function loadMerchantEditView(merchantId: string) {
  if (!z.string().uuid().safeParse(merchantId).success) notFound();

  const [currentLedger, dependencies] = await Promise.all([
    getCurrentLedgerOrRedirect(),
    createServerRequestDependencies(),
  ]);

  try {
    const service = createRequestContainer(dependencies).merchant.service;
    const merchant = await service.getMerchant({
      ledgerId: currentLedger.id,
      merchantId,
    });
    const tags = await service.listTags({ ledgerId: currentLedger.id });
    return {
      ledgerId: currentLedger.id,
      merchant,
      tags,
    };
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}

/** 商家消费详情页（#1502）的商家资料；只读成员也能看。 */
export async function loadMerchantProfileView(merchantId: string) {
  if (!z.string().uuid().safeParse(merchantId).success) notFound();

  const [currentLedger, dependencies] = await Promise.all([
    getCurrentLedgerOrRedirect(),
    createServerRequestDependencies(),
  ]);

  try {
    return await createRequestContainer(
      dependencies,
    ).merchant.service.getMerchantProfile({
      ledgerId: currentLedger.id,
      merchantId,
    });
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
