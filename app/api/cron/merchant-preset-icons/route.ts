import { handleMerchantPresetIconRequest } from "internal/ledger/adapter/next/merchantPresetIconRoute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** 每周一把创建账本向导预设商家的头像补进 Storage（已存在的跳过）。 */
export async function GET(request: Request) {
  return handleMerchantPresetIconRequest(request);
}
