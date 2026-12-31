// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from "next/cache";

import { accountDetailPagePath, routePaths } from "config/paths";
import { revalidateAccountMutation } from "internal/account/adapter/next/revalidate";

describe("revalidateAccountMutation", () => {
  it("刷新账户、账户详情、交易记录和仪表盘页面", () => {
    revalidateAccountMutation();
    expect(revalidatePath).toHaveBeenCalledTimes(4);
    expect(vi.mocked(revalidatePath).mock.calls).toEqual([
      [routePaths.accounts],
      [accountDetailPagePath, "page"],
      [routePaths.transactions],
      [routePaths.dashboard],
    ]);
  });
});
