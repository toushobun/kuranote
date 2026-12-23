// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadHomeGreetingContext } from "internal/user/adapter/next/loadHomeGreetingContext";

const mocks = vi.hoisted(() => ({
  createServerRequestDependencies: vi.fn(),
  getCurrentProfile: vi.fn(),
  getOwnEntryTimeSpan: vi.fn(),
}));

vi.mock("internal/container", () => ({
  createRequestContainer: () => ({
    user: {
      service: {
        getCurrentProfile: mocks.getCurrentProfile,
        getOwnEntryTimeSpan: mocks.getOwnEntryTimeSpan,
      },
    },
  }),
}));

vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createServerRequestDependencies,
}));

const disabledContext = {
  enabled: false,
  firstEntryAt: null,
  holidays: [],
  lastEntryAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-23T05:00:00Z"));
  mocks.createServerRequestDependencies.mockResolvedValue({});
  mocks.getOwnEntryTimeSpan.mockResolvedValue({
    firstCreatedAt: "2025-03-10T03:00:00Z",
    lastCreatedAt: "2026-12-20T03:00:00Z",
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("loadHomeGreetingContext", () => {
  it("启用时返回记账时间与所选国家前后一年的节日", async () => {
    mocks.getCurrentProfile.mockResolvedValue({
      homeGreetingEnabled: true,
      homeGreetingHolidayCountries: ["US"],
    });

    const context = await loadHomeGreetingContext();

    expect(context).toMatchObject({
      enabled: true,
      firstEntryAt: "2025-03-10T03:00:00Z",
      lastEntryAt: "2026-12-20T03:00:00Z",
    });
    expect(
      context.holidays
        .filter((holiday) => holiday.key === "thanksgiving")
        .map((holiday) => holiday.startDateKey),
    ).toEqual(["2025-11-27", "2026-11-26", "2027-11-25"]);
    expect(
      context.holidays.some((holiday) => holiday.key === "springFestival"),
    ).toBe(false);
  });

  it("关闭时不读取记账时间", async () => {
    mocks.getCurrentProfile.mockResolvedValue({
      homeGreetingEnabled: false,
      homeGreetingHolidayCountries: ["CN"],
    });

    await expect(loadHomeGreetingContext()).resolves.toEqual(disabledContext);
    expect(mocks.getOwnEntryTimeSpan).not.toHaveBeenCalled();
  });

  it("读取失败时只显示默认语，不让首页出错", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    mocks.getCurrentProfile.mockRejectedValue(new Error("boom"));

    await expect(loadHomeGreetingContext()).resolves.toEqual(disabledContext);
    expect(consoleError).toHaveBeenCalledWith(
      "[user] home greeting context load failed",
      { errorName: "Error" },
    );
    consoleError.mockRestore();
  });
});
