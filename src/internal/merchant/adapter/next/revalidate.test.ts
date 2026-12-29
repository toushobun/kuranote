// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from "next/cache";

import { routePaths } from "config/paths";
import { revalidateMerchantMutation } from "internal/merchant/adapter/next/revalidate";

describe("revalidateMerchantMutation", () => {
  beforeEach(() => vi.clearAllMocks());

  it("统一刷新包含分类管理的商家页面", () => {
    revalidateMerchantMutation();

    expect(revalidatePath).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.merchants);
  });
});

it("指定商家时同时刷新列表、编辑页与商家详情页，不扩展到明细缓存", () => {
  vi.clearAllMocks();
  revalidateMerchantMutation("merchant-1");
  expect(revalidatePath).toHaveBeenCalledTimes(3);
  expect(revalidatePath).toHaveBeenCalledWith("/merchants");
  expect(revalidatePath).toHaveBeenCalledWith("/merchants/merchant-1/edit");
  expect(revalidatePath).toHaveBeenCalledWith("/merchants/merchant-1");
});
