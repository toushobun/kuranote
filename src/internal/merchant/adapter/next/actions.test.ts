// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  merchantErrorCodes,
  merchantErrorMessages,
  merchantWriteErrorMessages,
} from "internal/merchant/errors";
import {
  AuthorizationError,
  ConflictError,
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { MerchantActionState, MerchantStateAction } from "types/merchants";

const mocks = vi.hoisted(() => ({
  addPresets: vi.fn(),
  addPresetByKey: vi.fn(),
  matchPreset: vi.fn(),
  loadPresets: vi.fn(),
  archiveMerchant: vi.fn(),
  archiveMerchants: vi.fn(),
  archiveTag: vi.fn(),
  getMerchant: vi.fn(),
  mergeMerchants: vi.fn(),
  mergeIntoPreset: vi.fn(),
  loadMergeOptions: vi.fn(),
  createMerchant: vi.fn(),
  createTag: vi.fn(),
  fetchMerchantIcon: vi.fn(),
  downloadAvatarImage: vi.fn(),
  uploadAvatarImage: vi.fn(),
  createRequestContainer: vi.fn(),
  createServerRequestDependencies: vi.fn(),
  redirect: vi.fn(),
  requireCurrentUserAndLedger: vi.fn(),
  revalidateMerchantMutation: vi.fn(),
  reorderTags: vi.fn(),
  reorder: vi.fn(),
  updateMerchant: vi.fn(),
  updateTag: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));
vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  requireCurrentUserAndLedger: mocks.requireCurrentUserAndLedger,
}));
vi.mock("internal/container", () => ({
  createRequestContainer: mocks.createRequestContainer,
}));
vi.mock("internal/merchant/adapter/next/revalidate", () => ({
  revalidateMerchantMutation: mocks.revalidateMerchantMutation,
}));
vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createServerRequestDependencies,
}));

import {
  addMerchantPresets,
  loadMerchantPresets,
  archiveMerchant,
  archiveMerchantTag,
  archiveMerchants,
  createMerchant,
  createMerchantTag,
  downloadMerchantAvatarImage,
  fetchMerchantIcon,
  loadMerchantMergeOptions,
  matchMerchantPreset,
  mergeMerchants,
  reorderMerchantTags,
  reorderMerchants,
  updateMerchant,
  updateMerchantTag,
  uploadMerchantAvatarImage,
} from "internal/merchant/adapter/next/actions";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const merchantId = "00000000-0000-4000-8000-000000001001";
const aliasId = "00000000-0000-4000-8000-000000001002";
const tagId = "00000000-0000-4000-8000-000000002001";

function merchantForm(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  formData.set("merchantId", merchantId);
  formData.set("aliasId", aliasId);
  formData.set("alias", "来福");
  formData.set("addedAliases", "[]");
  formData.set("archivedAliasIds", "[]");
  formData.set("preferredAlias", "");
  formData.set("name", "LIFE");
  formData.set("websiteUrl", "https://example.com");
  formData.set("note", "常用超市");
  formData.set("icon", "supermarket");
  formData.set("tagId", tagId);
  for (const [key, value] of Object.entries(overrides)) {
    formData.set(key, value);
  }
  return formData;
}

function runAction(
  action: MerchantStateAction,
  formData = merchantForm(),
): Promise<MerchantActionState> {
  return action({}, formData);
}

function expectErrorState(state: MerchantActionState, message: string) {
  expect(state).toEqual({
    error: message,
    errorKey: expect.any(String),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.fetchMerchantIcon.mockResolvedValue({
    url: "https://t2.gstatic.com/faviconV2?url=https://example.com",
  });
  mocks.redirect.mockImplementation((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  });
  mocks.requireCurrentUserAndLedger.mockResolvedValue({
    currentLedger: { id: ledgerId },
  });
  mocks.createServerRequestDependencies.mockResolvedValue({});
  mocks.createRequestContainer.mockReturnValue({
    merchant: {
      presetService: {
        add: mocks.addPresets,
        addByKey: mocks.addPresetByKey,
        matchByName: mocks.matchPreset,
        load: mocks.loadPresets,
        loadMergeOptions: mocks.loadMergeOptions,
        mergeIntoPreset: mocks.mergeIntoPreset,
      },
      service: {
        archiveMerchant: mocks.archiveMerchant,
        archiveMerchants: mocks.archiveMerchants,
        archiveTag: mocks.archiveTag,
        getMerchant: mocks.getMerchant,
        mergeMerchants: mocks.mergeMerchants,
        createMerchant: mocks.createMerchant,
        createTag: mocks.createTag,
        fetchMerchantIcon: mocks.fetchMerchantIcon,
        downloadAvatarImage: mocks.downloadAvatarImage,
        uploadAvatarImage: mocks.uploadAvatarImage,
        findSummariesByIds: vi.fn(),
        listActiveOptions: vi.fn(),
        reorderTags: mocks.reorderTags,
        reorder: mocks.reorder,
        updateMerchant: mocks.updateMerchant,
        updateTag: mocks.updateTag,
      },
    },
  });
});

describe("Merchant Server Actions", () => {
  it("编辑页手动获取图标时只返回预览且不写库", async () => {
    const state = await fetchMerchantIcon({}, merchantForm());

    expect(state).toEqual({
      iconUrl: "https://t2.gstatic.com/faviconV2?url=https://example.com",
    });
    expect(mocks.fetchMerchantIcon).toHaveBeenCalledWith({
      ledgerId,
      websiteUrl: "https://example.com",
    });
    expect(mocks.revalidateMerchantMutation).not.toHaveBeenCalled();
  });

  it("头像图片按当前账本上传、下载，不写商家", async () => {
    mocks.uploadAvatarImage.mockResolvedValue("https://example.com/a.webp");
    mocks.downloadAvatarImage.mockResolvedValue({
      bytes: new Uint8Array([1]),
      contentType: "image/png",
    });
    const upload = new FormData();
    upload.set("image", new Blob(["x"], { type: "image/webp" }));
    const download = new FormData();
    download.set("imageUrl", "https://example.com/a.png");

    await expect(uploadMerchantAvatarImage({}, upload)).resolves.toEqual({
      iconUrl: "https://example.com/a.webp",
    });
    expect(mocks.uploadAvatarImage).toHaveBeenCalledWith(
      expect.objectContaining({ contentType: "image/webp", ledgerId }),
    );
    await expect(downloadMerchantAvatarImage({}, download)).resolves.toEqual({
      imageDataUrl: "data:image/png;base64,AQ==",
    });
    expect(mocks.downloadAvatarImage).toHaveBeenCalledWith({
      imageUrl: "https://example.com/a.png",
      ledgerId,
    });
    expect(mocks.updateMerchant).not.toHaveBeenCalled();
  });

  it("新增页手动获取只返回预览，保存商家时再落库", async () => {
    const formData = merchantForm({ merchantId: "" });

    const state = await fetchMerchantIcon({}, formData);

    expect(state).toEqual({
      iconUrl: "https://t2.gstatic.com/faviconV2?url=https://example.com",
    });
    expect(mocks.fetchMerchantIcon).toHaveBeenCalledWith({
      ledgerId,
      websiteUrl: "https://example.com",
    });
    expect(mocks.revalidateMerchantMutation).not.toHaveBeenCalled();
  });

  it.each([
    {
      action: createMerchant,
      expected: merchantErrorMessages[merchantErrorCodes.nameRequired],
      formData: merchantForm({ name: "" }),
      name: "新增商家",
    },
    {
      action: updateMerchant,
      expected: merchantErrorMessages[merchantErrorCodes.merchantInvalid],
      formData: merchantForm({ merchantId: "invalid" }),
      name: "更新商家",
    },
    {
      action: archiveMerchant,
      expected: merchantErrorMessages[merchantErrorCodes.merchantInvalid],
      formData: merchantForm({ merchantId: "invalid" }),
      name: "删除商家",
    },
  ])(
    "$name 校验失败时返回 inline error state",
    async ({ action, expected, formData }) => {
      const state = await runAction(action, formData);

      expectErrorState(state, expected);
      expect(mocks.createServerRequestDependencies).not.toHaveBeenCalled();
      expect(mocks.revalidateMerchantMutation).not.toHaveBeenCalled();
      expect(mocks.redirect).not.toHaveBeenCalled();
    },
  );

  it("已知 AppError 返回可直接展示的安全文案", async () => {
    mocks.updateMerchant.mockRejectedValue(
      new RepositoryError(
        merchantErrorCodes.updateFailed,
        merchantWriteErrorMessages.updateFailed,
      ),
    );

    const state = await runAction(updateMerchant);

    expectErrorState(state, merchantWriteErrorMessages.updateFailed);
    expect(mocks.revalidateMerchantMutation).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("标签排序时账本状态竞争返回具体安全文案", async () => {
    mocks.reorderTags.mockRejectedValue(
      new ConflictError(
        merchantErrorCodes.ledgerInvalid,
        merchantErrorMessages[merchantErrorCodes.ledgerInvalid],
      ),
    );
    const formData = merchantForm();
    formData.set("tagIds", JSON.stringify([tagId]));

    const state = await reorderMerchantTags(formData);

    expectErrorState(
      state,
      merchantErrorMessages[merchantErrorCodes.ledgerInvalid],
    );
    expect(mocks.revalidateMerchantMutation).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("未知异常记录安全日志并返回通用文案", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mocks.createMerchant.mockRejectedValue(
      new Error("password=secret database unavailable"),
    );

    const state = await runAction(createMerchant);

    expectErrorState(
      state,
      merchantErrorMessages[merchantErrorCodes.createFailed],
    );
    expect(JSON.stringify(state)).not.toContain("password");
    expect(JSON.stringify(state)).not.toContain("database");
    expect(consoleError).toHaveBeenCalledWith(
      "[merchant] create action failed unexpectedly",
      { errorName: "Error" },
    );
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("secret");
    expect(mocks.revalidateMerchantMutation).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("跨模块 AppError 不转发敏感文案并返回当前操作 fallback", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mocks.updateMerchant.mockRejectedValue(
      new ValidationError(
        "account_name_required",
        "password=secret database connection failed",
      ),
    );

    const state = await runAction(updateMerchant);

    expectErrorState(
      state,
      merchantErrorMessages[merchantErrorCodes.updateFailed],
    );
    expect(JSON.stringify(state)).not.toContain("secret");
    expect(JSON.stringify(state)).not.toContain("database");
    expect(consoleError).toHaveBeenCalledWith(
      "[merchant] update action failed unexpectedly",
      { errorName: "ValidationError" },
    );
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("secret");
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain("database");
    expect(mocks.revalidateMerchantMutation).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("依赖初始化失败时返回安全提示且不调用 Service", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mocks.createServerRequestDependencies.mockRejectedValueOnce(
      new Error("connection string"),
    );

    const state = await runAction(archiveMerchant);

    expectErrorState(
      state,
      merchantErrorMessages[merchantErrorCodes.archiveFailed],
    );
    expect(mocks.createRequestContainer).not.toHaveBeenCalled();
    expect(mocks.archiveMerchant).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledWith(
      "[merchant] archive action failed unexpectedly",
      { errorName: "Error" },
    );
    consoleError.mockRestore();
  });

  it("Container 初始化失败时返回安全提示", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mocks.createRequestContainer.mockImplementationOnce(() => {
      throw new Error("container unavailable");
    });

    const state = await runAction(updateMerchant);

    expectErrorState(
      state,
      merchantErrorMessages[merchantErrorCodes.updateFailed],
    );
    expect(mocks.updateMerchant).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledWith(
      "[merchant] update action failed unexpectedly",
      { errorName: "Error" },
    );
    consoleError.mockRestore();
  });

  it("登录跳转保持 Next.js 原有控制流", async () => {
    mocks.requireCurrentUserAndLedger.mockRejectedValueOnce(
      new Error("NEXT_REDIRECT:/login"),
    );

    await expect(runAction(createMerchant)).rejects.toThrow(
      "NEXT_REDIRECT:/login",
    );
    expect(mocks.createServerRequestDependencies).not.toHaveBeenCalled();
    expect(mocks.createMerchant).not.toHaveBeenCalled();
  });

  it.each([
    {
      expected: "/transactions/new?type=expense",
      name: "合法 returnTo 时直接返回来源页面",
      returnTo: "/transactions/new?type=expense",
    },
    {
      expected: "/merchants?result=created",
      name: "站外 returnTo 时维持跳回商家列表",
      returnTo: "https://evil.example.com",
    },
    {
      expected: "/merchants?result=created",
      name: "协议相对 returnTo 时维持跳回商家列表",
      returnTo: "//evil.example.com",
    },
  ])("新增商家成功后$name", async ({ expected, returnTo }) => {
    mocks.createMerchant.mockResolvedValue(merchantId);
    await expect(
      runAction(createMerchant, merchantForm({ returnTo })),
    ).rejects.toThrow(`NEXT_REDIRECT:${expected}`);
  });

  it("直接添加（带 presetKey）按预设添加，不按表单新建，成功后同样返回来源页面", async () => {
    mocks.addPresetByKey.mockResolvedValue(merchantId);
    await expect(
      runAction(
        createMerchant,
        merchantForm({ presetKey: "lawson", returnTo: "/transactions/new" }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/transactions/new");
    expect(mocks.addPresetByKey).toHaveBeenCalledWith(ledgerId, "lawson");
    expect(mocks.createMerchant).not.toHaveBeenCalled();
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalled();
  });

  it("记一笔内直接添加返回新商家，供选中", async () => {
    mocks.addPresetByKey.mockResolvedValue(merchantId);
    mocks.getMerchant.mockResolvedValue({
      aliases: [],
      display_name: "ローソン",
      icon_url: null,
      id: merchantId,
      name: "ローソン",
      note: null,
      tags: [],
    });
    const data = merchantForm({ presetKey: "lawson" });
    data.set("presentation", "dialog");
    await expect(runAction(createMerchant, data)).resolves.toMatchObject({
      createdMerchant: { id: merchantId, name: "ローソン" },
    });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("返回名称检查结果，读取失败时返回 null 不打扰", async () => {
    const check = { exists: false, preset: { key: "lawson" } };
    mocks.matchPreset.mockResolvedValueOnce(check);
    await expect(matchMerchantPreset("罗森")).resolves.toBe(check);
    expect(mocks.matchPreset).toHaveBeenCalledWith(ledgerId, "罗森");
    mocks.matchPreset.mockRejectedValueOnce(new Error("boom"));
    await expect(matchMerchantPreset("罗森")).resolves.toBeNull();
  });

  it("弹窗方式一次保存商家和别名并返回成功状态，不跳转", async () => {
    const data = merchantForm();
    data.set("presentation", "dialog");
    await expect(runAction(updateMerchant, data)).resolves.toMatchObject({
      success: "保存成功",
      successKey: expect.any(String),
    });
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalledWith(merchantId);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("商家操作成功后按流程导航或返回 inline 状态", async () => {
    for (const [action, path] of [
      [createMerchant, "/merchants?result=created"],
      [updateMerchant, "/merchants?result=updated"],
      [archiveMerchant, "/merchants?result=archived"],
    ] as const) {
      await expect(runAction(action)).rejects.toThrow(`NEXT_REDIRECT:${path}`);
    }

    expect(mocks.createMerchant).toHaveBeenCalledWith({
      ledgerId,
      name: "LIFE",
      note: "常用超市",
      previewIconUrl: null,
      siteUrl: "https://example.com",
      tagIds: [],
      addedAliases: [],
      preferredAlias: null,
    });
    expect(mocks.updateMerchant).toHaveBeenCalledWith({
      ledgerId,
      merchantId,
      name: "LIFE",
      note: "常用超市",
      previewIconUrl: null,
      siteUrl: "https://example.com",
      tagIds: [],
      addedAliases: [],
      archivedAliasIds: [],
      preferredAlias: null,
    });
    expect(mocks.archiveMerchant).toHaveBeenCalledWith({
      ledgerId,
      merchantId,
    });
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalledTimes(3);
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalledWith();
    expect(mocks.redirect).toHaveBeenCalledTimes(3);
  });

  it("连续相同错误生成不同 errorKey", async () => {
    const firstState = await runAction(
      createMerchant,
      merchantForm({ name: "" }),
    );
    const secondState = await runAction(
      createMerchant,
      merchantForm({ name: "" }),
    );

    expect(firstState.error).toBe(secondState.error);
    expect(firstState.errorKey).toEqual(expect.any(String));
    expect(secondState.errorKey).toEqual(expect.any(String));
    expect(firstState.errorKey).not.toBe(secondState.errorKey);
  });

  it("标签新增、更新、删除与排序成功后返回成功态并刷新页面", async () => {
    await expect(runAction(createMerchantTag)).resolves.toEqual({
      success: "新增成功",
      successKey: expect.any(String),
    });
    await expect(runAction(updateMerchantTag)).resolves.toEqual({
      success: "保存成功",
      successKey: expect.any(String),
    });
    await expect(runAction(archiveMerchantTag)).resolves.toEqual({
      success: "删除成功",
      successKey: expect.any(String),
    });
    const reorderForm = merchantForm();
    reorderForm.set("tagIds", JSON.stringify([tagId]));
    await expect(reorderMerchantTags(reorderForm)).resolves.toEqual({});

    expect(mocks.createTag).toHaveBeenCalledWith({
      icon: "supermarket",
      ledgerId,
      name: "LIFE",
    });
    expect(mocks.updateTag).toHaveBeenCalledWith({
      icon: "supermarket",
      ledgerId,
      name: "LIFE",
      tagId,
    });
    expect(mocks.archiveTag).toHaveBeenCalledWith({ ledgerId, tagId });
    expect(mocks.reorderTags).toHaveBeenCalledWith({
      ledgerId,
      tagIds: [tagId],
    });
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalledTimes(4);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("reorderMerchants", () => {
  it("只使用服务端当前账本与会话身份并刷新页面缓存", async () => {
    const form = merchantForm({
      ledgerId: "forged-ledger",
      userId: "forged-user",
      role: "owner",
      merchantIds: JSON.stringify([merchantId]),
    });
    await expect(reorderMerchants(form)).resolves.toEqual({});
    expect(mocks.requireCurrentUserAndLedger).toHaveBeenCalledOnce();
    expect(mocks.reorder).toHaveBeenCalledWith({
      ledgerId,
      merchantIds: [merchantId],
    });
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalledOnce();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
  it.each([
    "",
    "null",
    "{}",
    "[]",
    '["invalid"]',
    JSON.stringify([merchantId, merchantId]),
  ])("非法排序内容返回当前请求错误：%s", async (merchantIds) => {
    expectErrorState(
      await reorderMerchants(merchantForm({ merchantIds })),
      merchantErrorMessages[merchantErrorCodes.merchantOrderInvalid],
    );
    expect(mocks.reorder).not.toHaveBeenCalled();
  });
  it("排序失败返回安全文案和新的反馈标识且不导航", async () => {
    mocks.reorder.mockRejectedValue(
      new ConflictError(
        merchantErrorCodes.merchantSetInvalid,
        merchantErrorMessages[merchantErrorCodes.merchantSetInvalid],
      ),
    );
    const form = merchantForm({ merchantIds: JSON.stringify([merchantId]) });
    const first = await reorderMerchants(form);
    const second = await reorderMerchants(form);
    expectErrorState(
      first,
      merchantErrorMessages[merchantErrorCodes.merchantSetInvalid],
    );
    expect(first.errorKey).not.toBe(second.errorKey);
    expect(mocks.revalidateMerchantMutation).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("addMerchantPresets", () => {
  function presetForm() {
    const form = new FormData();
    form.append("regions", "jp");
    form.set("templateVersion", "1");
    form.append("selectedKeys", "amazon");
    return form;
  }
  it("只向 Service 提交 key、币种与版本，成功沿用结果查询参数", async () => {
    mocks.addPresets.mockResolvedValue(2);
    const form = presetForm();
    form.set("name", "伪造资料");
    await expect(addMerchantPresets({}, form)).rejects.toThrow(
      "NEXT_REDIRECT:/merchants?result=presets-added&count=2",
    );
    expect(mocks.addPresets).toHaveBeenCalledWith(ledgerId, {
      regions: ["jp"],
      templateVersion: 1,
      selectedKeys: ["amazon"],
    });
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith(
      "/merchants?result=presets-added&count=2",
    );
  });
  it("记一笔内嵌预设成功只返回状态，不依赖同页重定向", async () => {
    mocks.addPresets.mockResolvedValue(3);
    const form = presetForm();
    form.set("presentation", "dialog");
    expect(await addMerchantPresets({}, form)).toEqual({
      success: "已添加 3 个商家",
    });
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalledOnce();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
  it("非法表单返回集中错误文案，不写入或跳转", async () => {
    expectErrorState(
      await addMerchantPresets({}, new FormData()),
      merchantErrorMessages.merchant_preset_invalid,
    );
    expect(mocks.addPresets).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
  it("业务校验失败返回可展示的 Action 失败状态", async () => {
    mocks.addPresets.mockRejectedValue(
      new ValidationError(
        merchantErrorCodes.merchantPresetInvalid,
        merchantErrorMessages.merchant_preset_invalid,
      ),
    );
    expectErrorState(
      await addMerchantPresets({}, presetForm()),
      merchantErrorMessages.merchant_preset_invalid,
    );
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
  it("未知异常不泄露原始信息", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.addPresets.mockRejectedValue(new Error("private SQL"));
    expectErrorState(
      await addMerchantPresets({}, presetForm()),
      merchantErrorMessages.merchant_preset_add_failed,
    );
    spy.mockRestore();
  });
});

describe("loadMerchantPresets", () => {
  it("按登录用户当前账本读取精简选项，不写入、刷新或导航", async () => {
    const options = {
      regions: ["jp"],
      templateVersion: 1,
      groups: [],
      items: [],
      addedKeys: [],
    };
    mocks.loadPresets.mockResolvedValue(options);
    expect(await loadMerchantPresets()).toEqual({ options });
    expect(mocks.loadPresets).toHaveBeenCalledWith(ledgerId);
    expect(mocks.addPresets).not.toHaveBeenCalled();
    expect(mocks.revalidateMerchantMutation).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
  it("无管理权限时返回安全失败状态，不导航", async () => {
    mocks.loadPresets.mockRejectedValue(
      new AuthorizationError(
        merchantErrorCodes.permissionDenied,
        merchantErrorMessages.permission_denied,
      ),
    );
    expectErrorState(
      await loadMerchantPresets(),
      merchantErrorMessages.permission_denied,
    );
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
  it("数据库读取失败和未知异常均不泄露内部信息", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.loadPresets.mockRejectedValueOnce(
      new RepositoryError(
        merchantErrorCodes.merchantPresetLoadFailed,
        merchantErrorMessages.merchant_preset_load_failed,
      ),
    );
    mocks.loadPresets.mockRejectedValueOnce(new Error("private SQL"));
    const first = await loadMerchantPresets();
    const second = await loadMerchantPresets();
    expectErrorState(first, merchantErrorMessages.merchant_preset_load_failed);
    expectErrorState(second, merchantErrorMessages.merchant_preset_load_failed);
    expect(first.errorKey).not.toBe(second.errorKey);
    spy.mockRestore();
  });
});

describe("createMerchant 弹层模式", () => {
  it("返回已保存的商家头像与分类，不跳转", async () => {
    mocks.createMerchant.mockResolvedValue(merchantId);
    mocks.getMerchant.mockResolvedValue({
      id: merchantId,
      display_name: "LIFE",
      name: "LIFE",
      aliases: [],
      note: "常用超市",
      icon_url: "https://example.com/icon.png",
      tags: [],
    });
    const result = await createMerchant(
      {},
      merchantForm({ presentation: "dialog" }),
    );
    expect(result).toEqual({
      createdMerchant: {
        id: merchantId,
        name: "LIFE",
        icon_url: "https://example.com/icon.png",
        hasTransactions: false,
        searchTexts: [
          { kind: "formal", text: "LIFE" },
          { kind: "note", text: "常用超市" },
        ],
        tags: [],
      },
    });
    expect(mocks.createMerchant).toHaveBeenCalledOnce();
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("商家合并 actions #1250", () => {
  const targetMerchantId = "00000000-0000-4000-8000-000000001003";

  it("带 targetMerchantId 时合并到账本里的商家", async () => {
    await expect(
      runAction(mergeMerchants, merchantForm({ targetMerchantId })),
    ).rejects.toThrow("NEXT_REDIRECT:/merchants?result=merged");
    expect(mocks.mergeMerchants).toHaveBeenCalledWith({
      ledgerId,
      name: "LIFE",
      sourceMerchantId: merchantId,
      targetMerchantId,
    });
    expect(mocks.mergeIntoPreset).not.toHaveBeenCalled();
  });

  it("带 presetKey 时先按预设添加再合并", async () => {
    await expect(
      runAction(mergeMerchants, merchantForm({ presetKey: "nishimatsuya" })),
    ).rejects.toThrow("NEXT_REDIRECT:/merchants?result=merged");
    expect(mocks.mergeIntoPreset).toHaveBeenCalledWith({
      ledgerId,
      name: "LIFE",
      presetKey: "nishimatsuya",
      sourceMerchantId: merchantId,
    });
    expect(mocks.mergeMerchants).not.toHaveBeenCalled();
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalled();
  });

  it("预设合并失败时返回错误，不跳转", async () => {
    mocks.mergeIntoPreset.mockRejectedValue(
      new ConflictError(
        merchantErrorCodes.merchantMergeFailed,
        merchantErrorMessages[merchantErrorCodes.merchantMergeFailed],
      ),
    );
    const state = await runAction(
      mergeMerchants,
      merchantForm({ presetKey: "nishimatsuya" }),
    );
    expectErrorState(
      state,
      merchantErrorMessages[merchantErrorCodes.merchantMergeFailed],
    );
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("读取合并候选时同时带上预设商家", async () => {
    const mergeOptions = { options: [], presets: [], sourceRecordCount: 0 };
    mocks.loadMergeOptions.mockResolvedValue(mergeOptions);
    await expect(loadMerchantMergeOptions(merchantId)).resolves.toEqual({
      mergeOptions,
    });
    expect(mocks.loadMergeOptions).toHaveBeenCalledWith({
      ledgerId,
      merchantId,
    });
  });
});

describe("archiveMerchants（#1327 多选删除）", () => {
  it("删除所选商家，返回结果并让列表刷新", async () => {
    mocks.archiveMerchants.mockResolvedValue({
      deletedCount: 1,
      skippedCount: 0,
    });

    await expect(archiveMerchants([merchantId, merchantId])).resolves.toEqual({
      successKey: expect.any(String),
      summary: { deletedCount: 1, skippedCount: 0 },
    });
    expect(mocks.archiveMerchants).toHaveBeenCalledWith({
      ledgerId,
      merchantIds: [merchantId],
    });
    expect(mocks.revalidateMerchantMutation).toHaveBeenCalled();
  });

  it("一个都没删掉时不刷新", async () => {
    mocks.archiveMerchants.mockResolvedValue({
      deletedCount: 0,
      skippedCount: 1,
    });

    await archiveMerchants([merchantId]);
    expect(mocks.revalidateMerchantMutation).not.toHaveBeenCalled();
  });

  it("id 不正确时不调用服务", async () => {
    expectErrorState(await archiveMerchants([]), "商家指定不正确。");
    expect(mocks.archiveMerchants).not.toHaveBeenCalled();
  });
});
