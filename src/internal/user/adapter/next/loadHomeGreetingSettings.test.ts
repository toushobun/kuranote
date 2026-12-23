// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { loadHomeGreetingSettings } from "internal/user/adapter/next/loadHomeGreetingSettings";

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

describe("loadHomeGreetingSettings", () => {
  it("返回本人的问候语设置", async () => {
    mocks.getCurrentProfile.mockResolvedValue({
      homeGreetingEnabled: false,
      homeGreetingHolidayCountries: ["JP"],
    });

    await expect(loadHomeGreetingSettings()).resolves.toEqual({
      enabled: false,
      holidayCountries: ["JP"],
    });
  });
});
