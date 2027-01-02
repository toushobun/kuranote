// @vitest-environment node

import { describe, expect, it } from "vitest";

import { userErrorMessages } from "internal/user/errors";
import {
  parsePickerColumnsForm,
  parseLocaleForm,
  parseThemeKeyForm,
  parseTransactionColorSchemeForm,
  parseUpdateAvatarForm,
  parseUpdateDisplayNameForm,
  updateUserProfileRequestSchema,
} from "internal/user/schema";

describe("user schema", () => {
  it.each([3, 4])("接受列数 %s", (columns) => {
    const data = new FormData();
    data.set("picker", "category");
    data.set("columns", String(columns));
    expect(parsePickerColumnsForm(data)).toEqual({
      ok: true,
      value: { categoryPickerColumns: columns },
    });
  });

  it.each([
    ["merchant", "merchantPickerColumns"],
    ["category", "categoryPickerColumns"],
    ["account", "accountPickerColumns"],
  ])("%s 选择器的列数写入 %s", (picker, field) => {
    const data = new FormData();
    data.set("picker", picker);
    data.set("columns", "6");
    expect(parsePickerColumnsForm(data)).toEqual({
      ok: true,
      value: { [field]: 6 },
    });
  });

  it.each([
    ["merchant", "frequentMerchantCount", "24"],
    ["account", "recommendedAccountCount", "3"],
  ])("%s 选择器的常用显示数量写入 %s", (picker, field, count) => {
    const data = new FormData();
    data.set("picker", picker);
    data.set("frequentCount", count);
    expect(parsePickerColumnsForm(data)).toEqual({
      ok: true,
      value: { [field]: Number(count) },
    });
  });

  it.each([
    ["merchant", "2"],
    ["merchant", "25"],
    ["merchant", "8.5"],
    ["account", ""],
  ])("拒绝 %s 非法常用显示数量 %s", (picker, count) => {
    const data = new FormData();
    data.set("picker", picker);
    data.set("frequentCount", count);
    expect(parsePickerColumnsForm(data)).toEqual({
      ok: false,
      error: userErrorMessages.pickerFrequentCountInvalid,
    });
  });

  it("明细（分类）选择器没有常用显示数量，也不能同时传两个字段", () => {
    const category = new FormData();
    category.set("picker", "category");
    category.set("frequentCount", "8");
    const both = new FormData();
    both.set("picker", "merchant");
    both.set("columns", "4");
    both.set("frequentCount", "8");
    for (const data of [category, both]) {
      expect(parsePickerColumnsForm(data)).toEqual({
        ok: false,
        error: userErrorMessages.pickerColumnsInvalid,
      });
    }
  });

  it.each(["2", "7", "3.5", "", "abc"])("拒绝非法列数 %s", (columns) => {
    const data = new FormData();
    data.set("picker", "merchant");
    data.set("columns", columns);
    expect(parsePickerColumnsForm(data)).toEqual({
      ok: false,
      error: userErrorMessages.pickerColumnsInvalid,
    });
  });

  it("接受收支配色方案作为单一资料更新字段", () => {
    expect(
      updateUserProfileRequestSchema.safeParse({
        transactionColorScheme: "expense_green_income_red",
      }).success,
    ).toBe(true);
  });

  it("拒绝非法收支配色方案", () => {
    const formData = new FormData();
    formData.set("transactionColorScheme", "invalid");

    expect(parseTransactionColorSchemeForm(formData)).toEqual({
      error: userErrorMessages.transactionColorSchemeInvalid,
      ok: false,
    });
  });

  it("解析有效收支配色方案表单", () => {
    const formData = new FormData();
    formData.set("transactionColorScheme", "expense_red_income_green");

    expect(parseTransactionColorSchemeForm(formData)).toEqual({
      ok: true,
      value: { transactionColorScheme: "expense_red_income_green" },
    });
  });

  it("接受主题 key 作为单一资料更新字段", () => {
    expect(
      updateUserProfileRequestSchema.safeParse({ themeKey: "sakuraStory" })
        .success,
    ).toBe(true);
  });

  it("拒绝非法主题 key", () => {
    const formData = new FormData();
    formData.set("themeKey", "sakura_story");

    expect(parseThemeKeyForm(formData)).toEqual({
      error: userErrorMessages.themeKeyInvalid,
      ok: false,
    });
  });

  it.each(["zh-CN", "ja", "en"])("接受界面语言 %s", (locale) => {
    const formData = new FormData();
    formData.set("locale", locale);
    expect(parseLocaleForm(formData)).toEqual({ ok: true, value: { locale } });
  });

  it.each([["zh-TW"], ["fr"], [null]])(
    "不支持的界面语言 %s 返回语言校验错误",
    (locale) => {
      const formData = new FormData();
      if (locale) formData.set("locale", locale);
      expect(parseLocaleForm(formData)).toEqual({
        error: userErrorMessages.localeInvalid,
        ok: false,
      });
    },
  );

  it("API 更新资料可以只传界面语言", () => {
    expect(
      updateUserProfileRequestSchema.safeParse({ locale: "ja" }).success,
    ).toBe(true);
    expect(
      updateUserProfileRequestSchema.safeParse({ locale: "fr" }).success,
    ).toBe(false);
  });

  it("缺少主题 key 时返回主题校验错误", () => {
    expect(parseThemeKeyForm(new FormData())).toEqual({
      error: userErrorMessages.themeKeyInvalid,
      ok: false,
    });
  });

  it("解析有效主题 key 表单", () => {
    const formData = new FormData();
    formData.set("themeKey", "lavenderDream");

    expect(parseThemeKeyForm(formData)).toEqual({
      ok: true,
      value: { themeKey: "lavenderDream" },
    });
  });
});

const ledgerId = "00000000-0000-4000-8000-000000000101";

function createDisplayNameFormData(
  displayName: string | null,
  syncLedgerIds: string[] = [],
) {
  const formData = new FormData();
  if (displayName !== null) formData.set("displayName", displayName);
  syncLedgerIds.forEach((id) => formData.append("syncLedgerIds", id));
  return formData;
}

describe("parseUpdateDisplayNameForm", () => {
  it("去除首尾空白并解析勾选账本", () => {
    expect(
      parseUpdateDisplayNameForm(
        createDisplayNameFormData(" 新昵称 ", [ledgerId]),
      ),
    ).toEqual({
      ok: true,
      value: { displayName: "新昵称", syncLedgerIds: [ledgerId] },
    });
  });

  it("没有勾选账本时解析为空数组", () => {
    expect(
      parseUpdateDisplayNameForm(createDisplayNameFormData("新昵称")),
    ).toEqual({
      ok: true,
      value: { displayName: "新昵称", syncLedgerIds: [] },
    });
  });

  it.each([
    ["缺少昵称", null, userErrorMessages.displayNameRequired],
    ["昵称为空白", "   ", userErrorMessages.displayNameRequired],
    ["昵称超过 100 字", "名".repeat(101), userErrorMessages.displayNameTooLong],
  ])("%s时返回源头校验文案", (_label, displayName, error) => {
    expect(
      parseUpdateDisplayNameForm(createDisplayNameFormData(displayName)),
    ).toEqual({ error, ok: false });
  });

  it("100 字昵称可以通过校验", () => {
    expect(
      parseUpdateDisplayNameForm(createDisplayNameFormData("名".repeat(100))),
    ).toMatchObject({ ok: true });
  });

  it("账本 ID 不是 UUID 时拒绝", () => {
    expect(
      parseUpdateDisplayNameForm(
        createDisplayNameFormData("新昵称", ["not-a-uuid"]),
      ),
    ).toEqual({ error: userErrorMessages.displayNameLedgerInvalid, ok: false });
  });
});

describe("parseUpdateAvatarForm", () => {
  function createAvatarForm(file?: FormDataEntryValue) {
    const formData = new FormData();
    if (file !== undefined) formData.set("avatar", file);
    return formData;
  }

  it.each(["image/jpeg", "image/png", "image/webp"])(
    "接受 %s 格式的头像",
    (type) => {
      const file = new File(["x"], "avatar", { type });

      expect(parseUpdateAvatarForm(createAvatarForm(file))).toEqual({
        ok: true,
        value: { contentType: type, file: expect.any(Blob) },
      });
    },
  );

  it.each([
    ["没有文件", undefined],
    ["字段不是文件", "avatar.webp"],
    ["文件为空", new File([], "avatar.webp", { type: "image/webp" })],
  ])("%s时要求选择图片", (_label, value) => {
    expect(parseUpdateAvatarForm(createAvatarForm(value))).toEqual({
      error: userErrorMessages.avatarFileRequired,
      ok: false,
    });
  });

  it("拒绝不支持的文件类型", () => {
    const file = new File(["x"], "avatar.gif", { type: "image/gif" });

    expect(parseUpdateAvatarForm(createAvatarForm(file))).toEqual({
      error: userErrorMessages.avatarFileTypeUnsupported,
      ok: false,
    });
  });

  it("1MB 以内可以通过，超过 1MB 时拒绝", () => {
    const limit = new File([new Uint8Array(1024 * 1024)], "a.webp", {
      type: "image/webp",
    });
    const tooLarge = new File([new Uint8Array(1024 * 1024 + 1)], "b.webp", {
      type: "image/webp",
    });

    expect(parseUpdateAvatarForm(createAvatarForm(limit)).ok).toBe(true);
    expect(parseUpdateAvatarForm(createAvatarForm(tooLarge))).toEqual({
      error: userErrorMessages.avatarFileTooLarge,
      ok: false,
    });
  });
});
