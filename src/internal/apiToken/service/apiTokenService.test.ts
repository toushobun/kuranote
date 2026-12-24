// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { apiTokenErrorCodes } from "internal/apiToken/errors";
import type { ApiTokenRepository } from "internal/apiToken/repository/apiTokenRepository";
import { createApiTokenService } from "internal/apiToken/service/apiTokenService";
import { hashApiToken } from "internal/apiToken/util/apiTokenSecret";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const now = new Date("2026-12-24T00:00:00.000Z");

function summary(
  overrides: Partial<{
    expiresAt: string | null;
    revokedAt: string | null;
  }> = {},
) {
  return {
    canWrite: true,
    createdAt: now.toISOString(),
    expiresAt: null,
    id: crypto.randomUUID(),
    lastUsedAt: null,
    ledgerId,
    name: "GPT",
    revokedAt: null,
    tokenPrefix: "kn_abcde",
    ...overrides,
  };
}

function setup(existing = [summary()]) {
  const repository = {
    insert: vi.fn().mockImplementation(async () => summary()),
    listByUser: vi.fn().mockResolvedValue(existing),
    revoke: vi.fn().mockResolvedValue(true),
  } satisfies ApiTokenRepository;
  const getAccessibleLedger = vi.fn().mockResolvedValue({
    baseCurrency: "JPY",
    currentUserRole: "owner",
    id: ledgerId,
    name: "家庭账本",
  });
  const service = createApiTokenService({
    apiTokenRepository: repository,
    currentLedgerService: { getAccessibleLedger },
    now: () => now,
    userId,
  });
  return { getAccessibleLedger, repository, service };
}

describe("apiTokenService", () => {
  it("生成令牌只存哈希，原文只在返回值里出现一次", async () => {
    const { getAccessibleLedger, repository, service } = setup();

    const created = await service.create({
      canWrite: false,
      ledgerId,
      lifetime: "never",
      name: "  GPT 记账  ",
    });

    expect(getAccessibleLedger).toHaveBeenCalledWith({ ledgerId, userId });
    const inserted = repository.insert.mock.calls[0]![0];
    expect(inserted).toMatchObject({
      canWrite: false,
      expiresAt: null,
      ledgerId,
      name: "GPT 记账",
      userId,
    });
    expect(inserted.tokenHash).toBe(hashApiToken(created.token));
    expect(JSON.stringify(inserted)).not.toContain(created.token);
    expect(created.token.startsWith(inserted.tokenPrefix)).toBe(true);
  });

  it("按有效期选项算出到期时间", async () => {
    const { repository, service } = setup();

    await service.create({
      canWrite: true,
      ledgerId,
      lifetime: "30d",
      name: "a",
    });
    await service.create({
      canWrite: true,
      ledgerId,
      lifetime: "1y",
      name: "b",
    });

    expect(repository.insert.mock.calls[0]![0].expiresAt).toBe(
      "2027-01-23T00:00:00.000Z",
    );
    expect(repository.insert.mock.calls[1]![0].expiresAt).toBe(
      "2027-12-24T00:00:00.000Z",
    );
  });

  it("有效令牌达到上限时不能再生成；作废、过期的不算", async () => {
    const active = Array.from({ length: 20 }, () => summary());
    const { repository, service } = setup(active);

    await expect(
      service.create({
        canWrite: true,
        ledgerId,
        lifetime: "never",
        name: "a",
      }),
    ).rejects.toMatchObject({ code: apiTokenErrorCodes.activeLimitReached });
    expect(repository.insert).not.toHaveBeenCalled();

    const mixed = setup([
      ...active.slice(1),
      summary({ revokedAt: now.toISOString() }),
      summary({ expiresAt: "2026-12-01T00:00:00.000Z" }),
    ]);
    await mixed.service.create({
      canWrite: true,
      ledgerId,
      lifetime: "never",
      name: "a",
    });
    expect(mixed.repository.insert).toHaveBeenCalledOnce();
  });

  it("作废不存在或已作废的令牌返回 404", async () => {
    const { repository, service } = setup();
    repository.revoke.mockResolvedValue(false);

    await expect(service.revoke("token-1")).rejects.toMatchObject({
      code: apiTokenErrorCodes.notFound,
    });
    expect(repository.revoke).toHaveBeenCalledWith(userId, "token-1");
  });
});
