// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { loadSettingsMenuProfile } from "internal/user/adapter/next/loadSettingsMenuProfile";

const mocks = vi.hoisted(() => ({
  getCurrentProfile: vi.fn(),
}));

vi.mock("internal/container", () => ({
  createRequestContainer: () => ({
    user: { service: { getCurrentProfile: mocks.getCurrentProfile } },
  }),
}));

vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: vi.fn().mockResolvedValue({}),
}));

describe("loadSettingsMenuProfile", () => {
  it("只返回本人的头像与昵称", async () => {
    mocks.getCurrentProfile.mockResolvedValue({
      avatarUrl: "https://example.com/a.png",
      displayName: "小布",
      email: "someone@example.com",
    });

    await expect(loadSettingsMenuProfile()).resolves.toEqual({
      avatarUrl: "https://example.com/a.png",
      displayName: "小布",
    });
  });
});
