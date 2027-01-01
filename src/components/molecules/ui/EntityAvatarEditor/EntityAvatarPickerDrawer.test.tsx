import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UserThemeProvider } from "theme/UserThemeProvider";

import { EntityAvatarPickerDrawer } from "./EntityAvatarPickerDrawer";

const mocks = vi.hoisted(() => ({ compressAvatarImage: vi.fn() }));
vi.mock("utils/avatarImage", () => ({
  compressAvatarImage: mocks.compressAvatarImage,
}));

afterEach(cleanup);

beforeEach(() => {
  mocks.compressAvatarImage.mockResolvedValue(
    new Blob(["small"], { type: "image/webp" }),
  );
});

function setup(kind: "account" | "merchant" = "account", iconUrl = "") {
  const onClose = vi.fn();
  const onSelect = vi.fn();
  const imageActions = {
    download: vi.fn(async () => ({
      imageDataUrl: "data:image/png;base64,AQ==",
    })),
    upload: vi.fn(async () => ({ iconUrl: "https://example.com/a.webp" })),
  };
  render(
    <EntityAvatarPickerDrawer
      iconUrl={iconUrl}
      imageActions={imageActions}
      kind={kind}
      onClose={onClose}
      onSelect={onSelect}
      open
    />,
    { wrapper: UserThemeProvider },
  );
  return { imageActions, onClose, onSelect };
}

describe("EntityAvatarPickerDrawer", () => {
  it("点预设图标即换上并关闭", () => {
    const { onClose, onSelect } = setup();

    const accountGroup = screen.getByRole("region", { name: "账户" });
    fireEvent.click(within(accountGroup).getByRole("button", { name: "银行" }));

    expect(onSelect).toHaveBeenCalledWith("kura:bank");
    expect(onClose).toHaveBeenCalled();
  });

  it("当前预设图标显示为已选中；商家没有「账户」分组", () => {
    setup("merchant", "kura:bread");

    expect(
      screen.queryByRole("region", { name: "账户" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "面包" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("搜索按名称和关键词过滤，搜不到时显示无结果", () => {
    setup();
    const search = screen.getByRole("searchbox", {
      name: "搜索图标，如 银行、咖啡",
    });

    fireEvent.change(search, { target: { value: "咖啡" } });
    expect(screen.getByRole("button", { name: "咖啡" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "银行" }),
    ).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "完全搜不到" } });
    expect(screen.getByText("无搜索结果")).toBeInTheDocument();
  });

  it("图片页选择图片后上传并换上", async () => {
    const { imageActions, onSelect } = setup();
    fireEvent.click(screen.getByRole("button", { name: "图片" }));

    const input =
      document.querySelector<HTMLInputElement>('input[type="file"]')!;
    fireEvent.change(input, {
      target: { files: [new File(["x"], "a.png", { type: "image/png" })] },
    });

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith("https://example.com/a.webp"),
    );
    expect(imageActions.upload).toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "粘贴复制的图片" }),
    ).toBeInTheDocument();
  });

  it("网址页填图片地址后导入", async () => {
    const { imageActions, onSelect } = setup();
    fireEvent.click(screen.getByRole("button", { name: "网址" }));

    const submit = screen.getByRole("button", { name: "使用这张图片" });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "图片网址" }), {
      target: { value: "https://example.com/logo.png" },
    });
    fireEvent.click(submit);

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith("https://example.com/a.webp"),
    );
    expect(imageActions.download).toHaveBeenCalled();
  });
});
