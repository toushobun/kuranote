import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SettingsPreferencesTemplate } from "./SettingsPreferences";

vi.mock("molecules/theme/UserThemePicker", () => ({
  UserThemePicker: () => <div>主题选择器</div>,
}));
vi.mock(
  "molecules/theme/TransactionColorSchemePicker/TransactionColorSchemePicker",
  () => ({
    TransactionColorSchemePicker: () => <div>收支颜色选择器</div>,
  }),
);

vi.mock("organisms/settings/HomeGreetingSettings/HomeGreetingSettings", () => ({
  HomeGreetingSettings: () => <div>问候语设置</div>,
}));
vi.mock("organisms/settings/LocaleSettings/LocaleSettings", () => ({
  LocaleSettings: () => <div>语言选择</div>,
}));

const updateThemeKeyAction = vi.fn();
const updateHomeGreetingSettingsAction = vi.fn();
const updateLocaleAction = vi.fn();
const updateTransactionColorSchemeAction = vi.fn();

afterEach(() => {
  cleanup();
  updateThemeKeyAction.mockClear();
  updateTransactionColorSchemeAction.mockClear();
});

function renderSettingsPreferencesTemplate() {
  return render(
    <SettingsPreferencesTemplate
      homeGreetingSettings={{ enabled: true, holidayCountries: ["CN"] }}
      updateHomeGreetingSettingsAction={updateHomeGreetingSettingsAction}
      updateLocaleAction={updateLocaleAction}
      updateThemeKeyAction={updateThemeKeyAction}
      updateTransactionColorSchemeAction={updateTransactionColorSchemeAction}
    />,
  );
}

describe("SettingsPreferencesTemplate", () => {
  it("显示标题和返回设置入口", () => {
    const { container } = renderSettingsPreferencesTemplate();

    expect(
      within(container).getByRole("heading", { name: "App 偏好设置" }),
    ).toBeInTheDocument();
    expect(
      within(container).getByRole("link", { name: "返回设置" }),
    ).toHaveAttribute("href", "/settings");
  });

  it("按主题换装、收支颜色、首页问候语、语言设置顺序显示入口", () => {
    const { container } = renderSettingsPreferencesTemplate();

    expect(
      within(container)
        .getAllByRole("button")
        .map((entry) => entry.textContent),
    ).toEqual([
      "主题换装",
      "收支颜色",
      "首页问候语",
      "语言 / Language简体中文",
    ]);
  });

  it("点击主题换装时展开主题选择器，再次点击时收起", () => {
    const { container } = renderSettingsPreferencesTemplate();
    const themeEntry = within(container).getByRole("button", {
      name: /主题换装/,
    });

    fireEvent.click(themeEntry);

    expect(themeEntry).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("主题选择器")).toBeInTheDocument();

    fireEvent.click(themeEntry);

    expect(themeEntry).toHaveAttribute("aria-expanded", "false");
  });

  it("点击首页问候语时显示问候语设置", () => {
    const { container } = renderSettingsPreferencesTemplate();

    fireEvent.click(
      within(container).getByRole("button", { name: /首页问候语/ }),
    );

    expect(screen.getByText("问候语设置")).toBeInTheDocument();
  });

  it("点击收支颜色时显示收支颜色选择器", () => {
    const { container } = renderSettingsPreferencesTemplate();

    fireEvent.click(
      within(container).getByRole("button", { name: /收支颜色/ }),
    );

    expect(screen.getByText("收支颜色选择器")).toBeInTheDocument();
  });

  it("展开一个选择器时收起另一个选择器", () => {
    const { container } = renderSettingsPreferencesTemplate();
    const themeEntry = within(container).getByRole("button", {
      name: /主题换装/,
    });
    const colorEntry = within(container).getByRole("button", {
      name: /收支颜色/,
    });

    fireEvent.click(themeEntry);
    expect(themeEntry).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(colorEntry);
    expect(themeEntry).toHaveAttribute("aria-expanded", "false");
    expect(colorEntry).toHaveAttribute("aria-expanded", "true");
  });

  it("点击语言时展开语言选择，右侧显示当前语言", () => {
    const { container } = renderSettingsPreferencesTemplate();
    const languageEntry = within(container).getByRole("button", {
      name: /Language/,
    });

    expect(languageEntry).toHaveTextContent("简体中文");
    fireEvent.click(languageEntry);

    expect(languageEntry).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("语言选择")).toBeInTheDocument();
  });
});
