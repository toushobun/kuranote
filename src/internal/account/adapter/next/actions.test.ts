// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  archiveAccount,
  createAccount,
  downloadAccountAvatarImage,
  fetchAccountIcon,
  updateAccount,
  uploadAccountAvatarImage,
} from "internal/account/adapter/next/actions";
import {
  AuthorizationError,
  ConflictError,
  RepositoryError,
} from "internal/shared/errors/appError";

import {
  accountErrorCodes,
  accountErrorMessages,
} from "internal/account/errors";

const mocks = vi.hoisted(() => ({
  listTransactionOptionsWithHolders: vi.fn(),
  archive: vi.fn(),
  fetchIcon: vi.fn(),
  downloadAvatarImage: vi.fn(),
  uploadAvatarImage: vi.fn(),
  create: vi.fn(),
  createRequestContainer: vi.fn(),
  createServerRequestDependencies: vi.fn(),
  getCurrentLedgerContext: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
  revalidatePath: vi.fn(),
  update: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("internal/ledger/adapter/next/currentLedgerContext", () => ({
  getCurrentLedgerContext: mocks.getCurrentLedgerContext,
}));
vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createServerRequestDependencies,
}));
vi.mock("internal/container", () => ({
  createRequestContainer: mocks.createRequestContainer,
}));

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const holderUserId = "00000000-0000-4000-8000-000000000041";
const accountId = "00000000-0000-4000-8000-000000000045";

function createFormData() {
  const formData = new FormData();
  formData.set("name", "现金");
  formData.set("type", "cash");
  formData.set("currency", "jpy");
  formData.set("initialBalance", "1000");
  formData.append("holderUserIds", holderUserId);
  return formData;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCurrentLedgerContext.mockResolvedValue({
    currentLedger: {
      baseCurrency: "JPY",
      currentUserRole: "owner",
      id: ledgerId,
      name: "家庭账本",
    },
    userId,
  });
  mocks.createServerRequestDependencies.mockResolvedValue({});
  mocks.createRequestContainer.mockReturnValue({
    account: {
      service: {
        listTransactionOptionsWithHolders:
          mocks.listTransactionOptionsWithHolders,
        archive: mocks.archive,
        fetchIcon: mocks.fetchIcon,
        downloadAvatarImage: mocks.downloadAvatarImage,
        uploadAvatarImage: mocks.uploadAvatarImage,
        create: mocks.create,
        getView: vi.fn(),
        update: mocks.update,
      },
    },
  });
  mocks.create.mockResolvedValue({ accountId });
  mocks.archive.mockResolvedValue(undefined);
  mocks.update.mockResolvedValue(undefined);
});

describe("Account Server Actions", () => {
  it("只预览图标，使用当前账本和登录用户", async () => {
    const websiteUrl = "https://example.com";
    const iconUrl =
      "https://www.google.com/s2/favicons?domain_url=https%3A%2F%2Fexample.com";
    mocks.fetchIcon.mockResolvedValue({ url: iconUrl });
    const data = new FormData();
    data.set("websiteUrl", websiteUrl);
    data.set("ledgerId", "伪造账本");
    expect(await fetchAccountIcon({}, data)).toEqual({ iconUrl });
    expect(mocks.fetchIcon).toHaveBeenCalledWith({
      ledgerId,
      userId,
      websiteUrl,
    });
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("获取失败返回安全错误文案", async () => {
    mocks.fetchIcon.mockRejectedValue(
      new RepositoryError("fetch_failed", "没有获取到图标"),
    );
    await expect(fetchAccountIcon({}, new FormData())).resolves.toMatchObject({
      error: "没有获取到图标",
    });
  });

  it("头像图片按当前账本和登录用户上传、下载", async () => {
    mocks.uploadAvatarImage.mockResolvedValue("https://example.com/a.webp");
    mocks.downloadAvatarImage.mockResolvedValue({
      bytes: new Uint8Array([1]),
      contentType: "image/png",
    });
    const upload = new FormData();
    upload.set("image", new Blob(["x"], { type: "image/webp" }));
    const download = new FormData();
    download.set("imageUrl", "https://example.com/a.png");

    await expect(uploadAccountAvatarImage({}, upload)).resolves.toEqual({
      iconUrl: "https://example.com/a.webp",
    });
    expect(mocks.uploadAvatarImage).toHaveBeenCalledWith(
      expect.objectContaining({ contentType: "image/webp", ledgerId, userId }),
    );
    await expect(downloadAccountAvatarImage({}, download)).resolves.toEqual({
      imageDataUrl: "data:image/png;base64,AQ==",
    });
    expect(mocks.downloadAvatarImage).toHaveBeenCalledWith({
      imageUrl: "https://example.com/a.png",
      ledgerId,
      userId,
    });
  });

  it("弹层模式返回持有人账户选项并失效缓存，不跳转", async () => {
    const account = {
      id: accountId,
      name: "现金",
      currency: "JPY",
      type: "cash",
      holders: [{ display_name: "我" }],
    };
    mocks.listTransactionOptionsWithHolders.mockResolvedValue([account]);
    const data = createFormData();
    data.set("presentation", "dialog");
    expect(await createAccount({}, data)).toEqual({ createdAccount: account });
    expect(mocks.create).toHaveBeenCalledOnce();
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/accounts");
  });
  it("同维度重名返回权威文案与新错误标识且不跳转", async () => {
    const message = accountErrorMessages[accountErrorCodes.nameDuplicate];
    mocks.create.mockRejectedValue(
      new ConflictError(accountErrorCodes.nameDuplicate, message),
    );
    const result = await createAccount({}, createFormData());
    expect(result).toEqual({ error: message, errorKey: expect.any(String) });
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("创建账户时忽略客户端伪造的 ledgerId 并复用模块缓存失效", async () => {
    const formData = createFormData();
    formData.set("ledgerId", "00000000-0000-4000-8000-000000000099");

    await expect(createAccount({}, formData)).rejects.toThrow(
      "NEXT_REDIRECT:/accounts?result=created",
    );

    expect(mocks.create).toHaveBeenCalledWith({
      cardLastDigits: [],
      currency: "JPY",
      holderPlaceholderId: null,
      holderUserIds: [holderUserId],
      initialBalance: 1000,
      ledgerId,
      name: "现金",
      type: "cash",
      userId,
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/accounts");
  });

  it.each([
    {
      expected: "/transactions/new?type=transfer",
      name: "合法 returnTo 时直接返回来源页面",
      returnTo: "/transactions/new?type=transfer",
    },
    {
      expected: "/accounts?result=created",
      name: "站外 returnTo 时维持跳回账户页面",
      returnTo: "https://evil.example.com",
    },
    {
      expected: "/accounts?result=created",
      name: "协议相对 returnTo 时维持跳回账户页面",
      returnTo: "//evil.example.com",
    },
  ])("创建账户成功后$name", async ({ expected, returnTo }) => {
    const formData = createFormData();
    formData.set("returnTo", returnTo);

    await expect(createAccount({}, formData)).rejects.toThrow(
      `NEXT_REDIRECT:${expected}`,
    );
  });

  it("更新账户成功后跳回账户页面", async () => {
    const formData = createFormData();
    formData.set("accountId", accountId);
    formData.delete("initialBalance");

    await expect(updateAccount({}, formData)).rejects.toThrow(
      "NEXT_REDIRECT:/accounts?result=updated",
    );
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ accountId, ledgerId, userId }),
    );
  });

  it("归档账户成功后传递 current ledger 并刷新账户页面", async () => {
    const formData = new FormData();
    formData.set("accountId", accountId);

    await expect(archiveAccount({}, formData)).rejects.toThrow(
      "NEXT_REDIRECT:/accounts?result=archived",
    );

    expect(mocks.archive).toHaveBeenCalledWith({
      accountId,
      ledgerId,
      userId,
    });
    expect(mocks.revalidatePath).toHaveBeenCalledTimes(4);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/accounts");
  });

  it("表单参数无效时不创建账户也不触发缓存失效", async () => {
    const formData = createFormData();
    formData.set("name", "");

    await expect(createAccount({}, formData)).resolves.toEqual({
      error: accountErrorMessages[accountErrorCodes.nameRequired],
      errorKey: expect.any(String),
    });

    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("不勾选持有人时仍可以创建账户", async () => {
    const formData = createFormData();
    formData.delete("holderUserIds");

    await expect(createAccount({}, formData)).rejects.toThrow(
      "NEXT_REDIRECT:/accounts?result=created",
    );

    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({ holderUserIds: [] }),
    );
  });

  it("归档账户失败时保留安全错误码且不触发缓存失效", async () => {
    mocks.archive.mockRejectedValue(
      new AuthorizationError("permission_denied", "没有权限"),
    );
    const formData = new FormData();
    formData.set("accountId", accountId);

    await expect(archiveAccount({}, formData)).resolves.toEqual({
      error: "没有权限",
      errorKey: expect.any(String),
    });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("账户操作显示非账户错误码的安全应用错误文案", async () => {
    mocks.create.mockRejectedValue(
      new RepositoryError("external_dependency_failed", "依赖服务暂时不可用。"),
    );

    await expect(createAccount({}, createFormData())).resolves.toEqual({
      error: "依赖服务暂时不可用。",
      errorKey: expect.any(String),
    });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
