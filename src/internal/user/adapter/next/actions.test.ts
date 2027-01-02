// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import { userErrorMessages } from "internal/user/errors";
import {
  AppError,
  ConflictError,
  RepositoryError,
} from "internal/shared/errors/appError";

import {
  updateAvatar,
  updateHomeGreetingSettings,
  updatePickerColumns,
  updateDisplayName,
  updateLocale,
  updateThemeKey,
  updateTransactionColorScheme,
} from "./actions";

const mocks = vi.hoisted(() => ({
  createDependencies: vi.fn(),
  revalidate: vi.fn(),
  revalidateHomeGreeting: vi.fn(),
  revalidateUserProfile: vi.fn(),
  updateCurrentAvatar: vi.fn(),
  updateCurrentDisplayName: vi.fn(),
  updateCurrentProfile: vi.fn(),
}));

vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createDependencies,
}));

vi.mock("internal/container", () => ({
  createRequestContainer: () => ({
    user: {
      service: {
        updateCurrentAvatar: mocks.updateCurrentAvatar,
        updateCurrentDisplayName: mocks.updateCurrentDisplayName,
        updateCurrentProfile: mocks.updateCurrentProfile,
      },
    },
  }),
}));

vi.mock("internal/user/adapter/next/revalidate", () => ({
  revalidateHomeGreetingSettingsMutation: mocks.revalidateHomeGreeting,
  revalidateTransactionColorSchemeMutation: mocks.revalidate,
  revalidateUserProfileMutation: mocks.revalidateUserProfile,
}));

function createFormData(value = "expense_red_income_green") {
  const formData = new FormData();
  formData.set("transactionColorScheme", value);
  return formData;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createDependencies.mockResolvedValue({});
  mocks.updateCurrentProfile.mockResolvedValue({
    transactionColorScheme: "expense_red_income_green",
  });
});

describe("updateTransactionColorScheme", () => {
  it("保存成功后失效设置页并返回新偏好", async () => {
    await expect(
      updateTransactionColorScheme({}, createFormData()),
    ).resolves.toEqual({
      success: "收支配色方案已保存。",
      transactionColorScheme: "expense_red_income_green",
    });
    expect(mocks.updateCurrentProfile).toHaveBeenCalledWith({
      transactionColorScheme: "expense_red_income_green",
    });
    expect(mocks.revalidate).toHaveBeenCalledOnce();
  });

  it("非法表单返回源头校验文案且不初始化依赖", async () => {
    await expect(
      updateTransactionColorScheme({}, createFormData("invalid")),
    ).resolves.toEqual({
      error: userErrorMessages.transactionColorSchemeInvalid,
      errorKey: expect.any(String),
    });
    expect(mocks.createDependencies).not.toHaveBeenCalled();
    expect(mocks.updateCurrentProfile).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("Service 应用错误直接返回安全文案", async () => {
    mocks.updateCurrentProfile.mockRejectedValue(
      new AppError("user_inactive", userErrorMessages.userInactive),
    );

    await expect(
      updateTransactionColorScheme({}, createFormData()),
    ).resolves.toEqual({
      error: userErrorMessages.userInactive,
      errorKey: expect.any(String),
    });
  });

  it("未知异常记录安全字段并返回通用提示", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mocks.updateCurrentProfile.mockRejectedValue(new Error("database failed"));

    await expect(
      updateTransactionColorScheme({}, createFormData()),
    ).resolves.toEqual({
      error: userErrorMessages.transactionColorSchemeUpdateFailed,
      errorKey: expect.any(String),
    });
    expect(consoleError).toHaveBeenCalledWith(
      "[user] transaction color scheme action failed unexpectedly",
      { errorName: "Error" },
    );
    consoleError.mockRestore();
  });
});

function createThemeKeyFormData(value = "sakuraStory") {
  const formData = new FormData();
  formData.set("themeKey", value);
  return formData;
}

describe("updateLocale", () => {
  function createLocaleFormData(locale = "ja") {
    const formData = new FormData();
    formData.set("locale", locale);
    return formData;
  }

  it("保存成功后返回写库后的语言，且不失效页面", async () => {
    mocks.updateCurrentProfile.mockResolvedValue({ locale: "ja" });

    await expect(updateLocale({}, createLocaleFormData())).resolves.toEqual({
      locale: "ja",
    });
    expect(mocks.updateCurrentProfile).toHaveBeenCalledWith({ locale: "ja" });
    expect(mocks.revalidate).not.toHaveBeenCalled();
    expect(mocks.revalidateUserProfile).not.toHaveBeenCalled();
  });

  it("不支持的语言返回校验文案且不初始化依赖", async () => {
    await expect(updateLocale({}, createLocaleFormData("fr"))).resolves.toEqual(
      {
        error: userErrorMessages.localeInvalid,
        errorKey: expect.any(String),
      },
    );
    expect(mocks.createDependencies).not.toHaveBeenCalled();
  });

  it("意外失败时返回安全文案", async () => {
    mocks.updateCurrentProfile.mockRejectedValue(new Error("db down"));
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    await expect(updateLocale({}, createLocaleFormData())).resolves.toEqual({
      error: userErrorMessages.localeUpdateFailed,
      errorKey: expect.any(String),
    });
    consoleError.mockRestore();
  });
});

describe("updateThemeKey", () => {
  beforeEach(() => {
    mocks.updateCurrentProfile.mockResolvedValue({ themeKey: "sakuraStory" });
  });

  it("保存成功后返回写库后的主题，且不失效页面", async () => {
    await expect(updateThemeKey({}, createThemeKeyFormData())).resolves.toEqual(
      { themeKey: "sakuraStory" },
    );
    expect(mocks.updateCurrentProfile).toHaveBeenCalledWith({
      themeKey: "sakuraStory",
    });
    expect(mocks.revalidate).not.toHaveBeenCalled();
    expect(mocks.revalidateUserProfile).not.toHaveBeenCalled();
  });

  it("非法主题返回源头校验文案且不初始化依赖", async () => {
    await expect(
      updateThemeKey({}, createThemeKeyFormData("sakura_story")),
    ).resolves.toEqual({
      error: userErrorMessages.themeKeyInvalid,
      errorKey: expect.any(String),
    });
    expect(mocks.createDependencies).not.toHaveBeenCalled();
    expect(mocks.updateCurrentProfile).not.toHaveBeenCalled();
  });

  it("Service 应用错误直接返回安全文案", async () => {
    mocks.updateCurrentProfile.mockRejectedValue(
      new AppError("user_inactive", userErrorMessages.userInactive),
    );

    await expect(updateThemeKey({}, createThemeKeyFormData())).resolves.toEqual(
      {
        error: userErrorMessages.userInactive,
        errorKey: expect.any(String),
      },
    );
  });

  it("Repository 失败时返回安全文案，不泄露数据库异常", async () => {
    mocks.updateCurrentProfile.mockRejectedValue(
      new RepositoryError(
        "user_profile_update_failed",
        userErrorMessages.profileUpdateFailed,
      ),
    );

    const state = await updateThemeKey({}, createThemeKeyFormData());

    expect(state).toEqual({
      error: userErrorMessages.profileUpdateFailed,
      errorKey: expect.any(String),
    });
  });

  it("未知异常记录安全字段并返回通用提示", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mocks.updateCurrentProfile.mockRejectedValue(new Error("database failed"));

    await expect(updateThemeKey({}, createThemeKeyFormData())).resolves.toEqual(
      {
        error: userErrorMessages.themeKeyUpdateFailed,
        errorKey: expect.any(String),
      },
    );
    expect(consoleError).toHaveBeenCalledWith(
      "[user] theme key action failed unexpectedly",
      { errorName: "Error" },
    );
    consoleError.mockRestore();
  });
});

const ledgerId = "00000000-0000-4000-8000-000000000101";

function createDisplayNameFormData(
  displayName = " 新昵称 ",
  syncLedgerIds: string[] = [ledgerId],
) {
  const formData = new FormData();
  formData.set("displayName", displayName);
  syncLedgerIds.forEach((id) => formData.append("syncLedgerIds", id));
  return formData;
}

describe("updateDisplayName", () => {
  beforeEach(() => {
    mocks.updateCurrentDisplayName.mockResolvedValue(undefined);
  });

  it("保存成功后失效用户资料相关页面", async () => {
    await expect(
      updateDisplayName({}, createDisplayNameFormData()),
    ).resolves.toEqual({
      success: "昵称已保存。",
      successKey: expect.any(String),
    });
    expect(mocks.updateCurrentDisplayName).toHaveBeenCalledWith({
      displayName: "新昵称",
      syncLedgerIds: [ledgerId],
    });
    expect(mocks.revalidateUserProfile).toHaveBeenCalledOnce();
  });

  it("非法表单返回源头校验文案且不调用 Service", async () => {
    await expect(
      updateDisplayName({}, createDisplayNameFormData("   ")),
    ).resolves.toEqual({
      error: userErrorMessages.displayNameRequired,
      errorKey: expect.any(String),
    });
    expect(mocks.createDependencies).not.toHaveBeenCalled();
    expect(mocks.updateCurrentDisplayName).not.toHaveBeenCalled();
    expect(mocks.revalidateUserProfile).not.toHaveBeenCalled();
  });

  it("账本昵称冲突时返回 Service 的安全文案且不失效页面", async () => {
    mocks.updateCurrentDisplayName.mockRejectedValue(
      new ConflictError(
        "display_name_ledger_conflict",
        "以下账本无法使用该昵称，昵称未修改。",
      ),
    );

    await expect(
      updateDisplayName({}, createDisplayNameFormData()),
    ).resolves.toEqual({
      error: "以下账本无法使用该昵称，昵称未修改。",
      errorKey: expect.any(String),
    });
    expect(mocks.revalidateUserProfile).not.toHaveBeenCalled();
  });

  it("未知异常记录安全字段并返回通用提示", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mocks.updateCurrentDisplayName.mockRejectedValue(new Error("db failed"));

    await expect(
      updateDisplayName({}, createDisplayNameFormData()),
    ).resolves.toEqual({
      error: userErrorMessages.displayNameUpdateFailed,
      errorKey: expect.any(String),
    });
    expect(consoleError).toHaveBeenCalledWith(
      "[user] display name action failed unexpectedly",
      { errorName: "Error" },
    );
    consoleError.mockRestore();
  });
});

function createAvatarFormData(
  file: FormDataEntryValue = new File(["webp"], "avatar.webp", {
    type: "image/webp",
  }),
) {
  const formData = new FormData();
  formData.set("avatar", file);
  return formData;
}

describe("updateAvatar", () => {
  beforeEach(() => {
    mocks.updateCurrentAvatar.mockResolvedValue({});
  });

  it("上传成功后失效用户资料相关页面", async () => {
    await expect(updateAvatar({}, createAvatarFormData())).resolves.toEqual({
      success: "头像已更换。",
      successKey: expect.any(String),
    });
    expect(mocks.updateCurrentAvatar).toHaveBeenCalledWith({
      contentType: "image/webp",
      file: expect.any(Blob),
    });
    expect(mocks.revalidateUserProfile).toHaveBeenCalledOnce();
  });

  it.each([
    ["不支持的文件类型", new File(["x"], "a.gif", { type: "image/gif" })],
    [
      "超过 1MB 的文件",
      new File([new Uint8Array(1024 * 1024 + 1)], "a.webp", {
        type: "image/webp",
      }),
    ],
    ["不是文件的字段", "avatar"],
  ])("%s返回源头校验文案且不调用 Service", async (_label, file) => {
    const result = await updateAvatar({}, createAvatarFormData(file));

    expect(result).toEqual({
      error: expect.any(String),
      errorKey: expect.any(String),
    });
    expect(mocks.createDependencies).not.toHaveBeenCalled();
    expect(mocks.updateCurrentAvatar).not.toHaveBeenCalled();
    expect(mocks.revalidateUserProfile).not.toHaveBeenCalled();
  });

  it("上传失败时返回 Service 的安全文案且不失效页面", async () => {
    mocks.updateCurrentAvatar.mockRejectedValue(
      new RepositoryError(
        "user_avatar_upload_failed",
        userErrorMessages.avatarUploadFailed,
      ),
    );

    await expect(updateAvatar({}, createAvatarFormData())).resolves.toEqual({
      error: userErrorMessages.avatarUploadFailed,
      errorKey: expect.any(String),
    });
    expect(mocks.revalidateUserProfile).not.toHaveBeenCalled();
  });

  it("未知异常记录安全字段并返回通用提示", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mocks.updateCurrentAvatar.mockRejectedValue(new Error("storage failed"));

    await expect(updateAvatar({}, createAvatarFormData())).resolves.toEqual({
      error: userErrorMessages.avatarUpdateFailed,
      errorKey: expect.any(String),
    });
    expect(consoleError).toHaveBeenCalledWith(
      "[user] avatar action failed unexpectedly",
      { errorName: "Error" },
    );
    consoleError.mockRestore();
  });
});

describe("updatePickerColumns", () => {
  it("保存指定选择器偏好且不刷新布局", async () => {
    const data = new FormData();
    data.set("picker", "merchant");
    data.set("columns", "3");
    expect(await updatePickerColumns({}, data)).toMatchObject({
      success: expect.any(String),
    });
    expect(mocks.updateCurrentProfile).toHaveBeenCalledWith({
      merchantPickerColumns: 3,
    });
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("非法值不执行写库", async () => {
    const data = new FormData();
    data.set("picker", "category");
    data.set("columns", "7");
    expect(await updatePickerColumns({}, data)).toMatchObject({
      error: userErrorMessages.pickerColumnsInvalid,
    });
    expect(mocks.updateCurrentProfile).not.toHaveBeenCalled();
  });
});

describe("updateHomeGreetingSettings", () => {
  function createGreetingFormData(
    enabled: string,
    countries: readonly string[],
  ) {
    const formData = new FormData();
    formData.set("enabled", enabled);
    countries.forEach((country) =>
      formData.append("holidayCountries", country),
    );
    return formData;
  }

  it("保存启用开关与节日国家，失效首页和设置页", async () => {
    mocks.updateCurrentProfile.mockResolvedValue({
      homeGreetingEnabled: true,
      homeGreetingHolidayCountries: ["CN", "US"],
    });

    await expect(
      updateHomeGreetingSettings(
        {},
        createGreetingFormData("true", ["US", "CN", "US"]),
      ),
    ).resolves.toEqual({
      settings: { enabled: true, holidayCountries: ["CN", "US"] },
    });
    expect(mocks.updateCurrentProfile).toHaveBeenCalledWith({
      homeGreetingEnabled: true,
      homeGreetingHolidayCountries: ["CN", "US"],
    });
    expect(mocks.revalidateHomeGreeting).toHaveBeenCalledOnce();
  });

  it("国家可以一个都不选", async () => {
    mocks.updateCurrentProfile.mockResolvedValue({
      homeGreetingEnabled: false,
      homeGreetingHolidayCountries: [],
    });

    await updateHomeGreetingSettings({}, createGreetingFormData("false", []));

    expect(mocks.updateCurrentProfile).toHaveBeenCalledWith({
      homeGreetingEnabled: false,
      homeGreetingHolidayCountries: [],
    });
  });

  it("不认识的国家不执行写库", async () => {
    await expect(
      updateHomeGreetingSettings({}, createGreetingFormData("true", ["KR"])),
    ).resolves.toMatchObject({
      error: userErrorMessages.homeGreetingSettingsInvalid,
    });
    expect(mocks.createDependencies).not.toHaveBeenCalled();
  });

  it("未知异常记录安全字段并返回通用提示", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    mocks.updateCurrentProfile.mockRejectedValue(new Error("boom"));

    await expect(
      updateHomeGreetingSettings({}, createGreetingFormData("true", ["CN"])),
    ).resolves.toMatchObject({
      error: userErrorMessages.homeGreetingSettingsUpdateFailed,
    });
    expect(consoleError).toHaveBeenCalledWith(
      "[user] home greeting settings action failed unexpectedly",
      { errorName: "Error" },
    );
    expect(mocks.revalidateHomeGreeting).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
