import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  HomeGreetingSettingsAction,
  HomeGreetingSettingsActionState,
} from "types/user";

import { HomeGreetingSettings } from "./HomeGreetingSettings";
import { echoHomeGreetingSettingsAction } from "./homeGreetingSettingsTestUtils";

afterEach(cleanup);

function renderSettings(
  action: HomeGreetingSettingsAction = vi.fn(echoHomeGreetingSettingsAction),
) {
  render(
    <HomeGreetingSettings
      action={action}
      initialSettings={{ enabled: true, holidayCountries: ["CN"] }}
    />,
  );
  return action;
}

function lastFormData(action: HomeGreetingSettingsAction) {
  const calls = vi.mocked(action).mock.calls;
  const formData = calls[calls.length - 1][1];
  return {
    enabled: formData.get("enabled"),
    holidayCountries: formData.getAll("holidayCountries"),
  };
}

describe("HomeGreetingSettings", () => {
  it("显示启用开关和节日国家，选中的国家带勾", () => {
    renderSettings();

    expect(screen.getByRole("switch", { name: "启用" })).toBeChecked();
    expect(screen.getByRole("button", { name: "中国" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "日本" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("勾选国家后立即保存，国家按固定顺序提交", async () => {
    const action = renderSettings();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "美国" }));
    });

    expect(screen.getByRole("button", { name: "美国" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(lastFormData(action)).toEqual({
      enabled: "true",
      holidayCountries: ["CN", "US"],
    });
  });

  it("关闭后隐藏节日国家并保存", async () => {
    const action = renderSettings();

    await act(async () => {
      fireEvent.click(screen.getByRole("switch", { name: "启用" }));
    });

    expect(screen.queryByRole("button", { name: "中国" })).toBeNull();
    expect(lastFormData(action)).toEqual({
      enabled: "false",
      holidayCountries: ["CN"],
    });
  });

  it("保存失败时回到保存前的状态并提示", async () => {
    renderSettings(vi.fn(async () => ({ error: "问候语设置保存失败" })));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "日本" }));
    });

    expect(screen.getByRole("button", { name: "日本" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByText("问候语设置保存失败")).toBeInTheDocument();
  });

  it("保存中在点的国家上显示小转圈，期间再点其他国家不响应", async () => {
    let finish: ((state: HomeGreetingSettingsActionState) => void) | undefined;
    const action = renderSettings(
      vi.fn(
        () =>
          new Promise<HomeGreetingSettingsActionState>((resolve) => {
            finish = resolve;
          }),
      ),
    );

    const japan = screen.getByRole("button", { name: "日本" });
    fireEvent.click(japan);

    expect(await within(japan).findByTestId("pending-spinner")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "美国" }));
    expect(action).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "美国" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    await act(async () => {
      finish?.({});
    });
  });
});
