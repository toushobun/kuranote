import "server-only";

import { ledgerSetupMerchants } from "internal/ledger/entity/ledgerSetupTemplate/merchants";
import {
  createWebsiteIconService,
  type WebsiteIconService,
} from "internal/shared/websiteIcon/websiteIconService";

/** Vercel 函数上限 60 秒，留出余量后未处理的官网留到下次执行。 */
const refreshBudgetMs = 45_000;
const refreshConcurrency = 4;

/**
 * 预设商家的头像地址按官网同步算出（向导与「从预设添加」不必等待抓取），
 * 这里定时把模板里所有官网的头像补进 Storage；已存在的跳过，可重复执行。
 */
export async function executeMerchantPresetIconRefresh({
  websiteIconService = createWebsiteIconService(),
  now = Date.now,
}: {
  websiteIconService?: Pick<WebsiteIconService, "storeMissingIcons">;
  now?: () => number;
} = {}) {
  const websiteUrls = ledgerSetupMerchants.flatMap(({ websiteUrl }) =>
    websiteUrl ? [websiteUrl] : [],
  );
  return websiteIconService.storeMissingIcons(websiteUrls, {
    concurrency: refreshConcurrency,
    deadline: now() + refreshBudgetMs,
  });
}
