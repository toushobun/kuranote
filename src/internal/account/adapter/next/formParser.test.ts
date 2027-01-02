// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  parseArchiveAccountForm,
  parseCreateAccountForm,
  parseUpdateAccountForm,
} from "internal/account/adapter/next/formParser";
import { accountErrorCodes } from "internal/account/errors";

const accountId = "00000000-0000-4000-8000-000000000045";
const holderUserId = "00000000-0000-4000-8000-000000000041";

function createFormData() {
  const formData = new FormData();
  formData.set("accountId", accountId);
  formData.set("name", " 现金 ");
  formData.set("type", "cash");
  formData.set("currency", " jpy ");
  formData.set("initialBalance", "1000.25");
  formData.append("holderUserIds", holderUserId);
  formData.append("holderUserIds", holderUserId);
  return formData;
}

describe("Account form parser", () => {
  it("创建表单规范化名称、货币、持有人和初始余额", () => {
    expect(parseCreateAccountForm(createFormData())).toEqual({
      ok: true,
      value: {
        cardLastDigits: [],
        currency: "JPY",
        holderPlaceholderId: null,
        holderUserIds: [holderUserId],
        initialBalance: 1000.25,
        name: "现金",
        type: "cash",
      },
    });
  });

  it("卡号后四位去重读取，不是 4 位数字时拒绝", () => {
    const formData = createFormData();
    formData.append("cardLastDigits", "6337");
    formData.append("cardLastDigits", "6337");
    formData.append("cardLastDigits", "1024");
    expect(parseCreateAccountForm(formData)).toEqual({
      ok: true,
      value: expect.objectContaining({ cardLastDigits: ["6337", "1024"] }),
    });

    formData.append("cardLastDigits", "12a4");
    expect(parseCreateAccountForm(formData)).toEqual({
      error: accountErrorCodes.cardLastDigitsInvalid,
      ok: false,
    });
  });

  it("编辑表单读取停用状态，没带时不改（#1597）", () => {
    const formData = createFormData();
    expect(parseUpdateAccountForm(formData)).toEqual({
      ok: true,
      value: expect.not.objectContaining({ isDisabled: expect.anything() }),
    });

    formData.set("isDisabled", "true");
    expect(parseUpdateAccountForm(formData)).toEqual({
      ok: true,
      value: expect.objectContaining({ isDisabled: true }),
    });

    formData.set("isDisabled", "false");
    expect(parseUpdateAccountForm(formData)).toEqual({
      ok: true,
      value: expect.objectContaining({ isDisabled: false }),
    });
  });

  it("创建表单的空初始余额默认按 0 处理", () => {
    const formData = createFormData();
    formData.set("initialBalance", "");

    expect(parseCreateAccountForm(formData)).toEqual({
      ok: true,
      value: expect.objectContaining({ initialBalance: 0 }),
    });
  });

  it("拒绝超过两位小数和非法货币", () => {
    const invalidBalance = createFormData();
    invalidBalance.set("initialBalance", "1.234");
    expect(parseCreateAccountForm(invalidBalance)).toEqual({
      error: accountErrorCodes.initialBalanceInvalid,
      ok: false,
    });

    const invalidCurrency = createFormData();
    invalidCurrency.set("currency", "JP");
    expect(parseCreateAccountForm(invalidCurrency)).toEqual({
      error: accountErrorCodes.currencyInvalid,
      ok: false,
    });
  });

  it("接受空持有人（0 个持有人）", () => {
    const noHolders = createFormData();
    noHolders.delete("holderUserIds");

    expect(parseCreateAccountForm(noHolders)).toEqual({
      ok: true,
      value: expect.objectContaining({ holderUserIds: [] }),
    });
  });

  it("持有人列表中存在非法 UUID 时拒绝", () => {
    const invalidHolders = createFormData();
    invalidHolders.append("holderUserIds", "not-a-uuid");

    expect(parseCreateAccountForm(invalidHolders)).toEqual({
      error: accountErrorCodes.holderInvalid,
      ok: false,
    });
  });

  it("持有人超过 1 个时拒绝", () => {
    const tooManyHolders = createFormData();
    tooManyHolders.append(
      "holderUserIds",
      "00000000-0000-4000-8000-000000000042",
    );

    expect(parseCreateAccountForm(tooManyHolders)).toEqual({
      error: accountErrorCodes.holderTooMany,
      ok: false,
    });
  });

  describe("占位持有人", () => {
    const placeholderId = "00000000-0000-4000-8000-000000000061";

    it("解析 holderPlaceholderId，且不产生用户持有人", () => {
      const formData = createFormData();
      formData.delete("holderUserIds");
      formData.set("holderPlaceholderId", ` ${placeholderId} `);

      expect(parseUpdateAccountForm(formData)).toEqual({
        ok: true,
        value: expect.objectContaining({
          holderPlaceholderId: placeholderId,
          holderUserIds: [],
        }),
      });
    });

    it("与 holderUserIds 同时提交时拒绝", () => {
      const formData = createFormData();
      formData.set("holderPlaceholderId", placeholderId);

      expect(parseCreateAccountForm(formData)).toEqual({
        error: accountErrorCodes.holderIdentityInvalid,
        ok: false,
      });
    });

    it("非法占位 ID 时拒绝", () => {
      const formData = createFormData();
      formData.delete("holderUserIds");
      formData.set("holderPlaceholderId", "not-a-uuid");

      expect(parseCreateAccountForm(formData)).toEqual({
        error: accountErrorCodes.holderInvalid,
        ok: false,
      });
    });
  });

  it("更新和归档表单拒绝非法账户 ID", () => {
    const formData = createFormData();
    formData.set("accountId", "invalid");

    expect(parseUpdateAccountForm(formData)).toEqual({
      error: accountErrorCodes.accountInvalid,
      ok: false,
    });
    expect(parseArchiveAccountForm(formData)).toEqual({
      error: accountErrorCodes.accountInvalid,
      ok: false,
    });
  });
  it.each(["", "1e2", "1.001", "1000000000000"])(
    "更新表单拒绝非法目标余额 %s",
    (value) => {
      const formData = createFormData();
      formData.set("targetBalance", value);
      expect(parseUpdateAccountForm(formData)).toEqual({
        ok: false,
        error: accountErrorCodes.balanceInvalid,
      });
    },
  );
  it("更新表单接受负余额并规范化备注", () => {
    const formData = createFormData();
    formData.set("targetBalance", " -12.34 ");
    formData.set("balanceAdjustmentNote", " 盘点 ");
    expect(parseUpdateAccountForm(formData)).toMatchObject({
      ok: true,
      value: { targetBalance: -12.34, balanceAdjustmentNote: "盘点" },
    });
  });
});
