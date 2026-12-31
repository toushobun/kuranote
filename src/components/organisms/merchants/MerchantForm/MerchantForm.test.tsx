import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import { expectFirstVisibleStackChildHasNoTopMargin } from "test/formStackSpacing";
import {
  addMerchantAlias,
  openMerchantDisplayNameDrawer,
  readMerchantAliasFormData,
} from "test/merchantDisplayNameDrawer";

import { MerchantForm } from "./MerchantForm";

afterEach(cleanup);

describe("MerchantForm", () => {
  it("带 returnTo 新增商家时首个内容没有额外上边距", () => {
    const { container } = render(
      <MerchantForm
        action={vi.fn()}
        fetchIconAction={vi.fn()}
        ledgerId="ledger-1"
        returnTo="/transactions/new"
      />,
    );

    expectFirstVisibleStackChildHasNoTopMargin(container.querySelector("form"));
  });

  it("编辑新增商家的各字段", () => {
    render(
      <MerchantForm
        action={vi.fn()}
        fetchIconAction={vi.fn()}
        ledgerId="ledger-1"
      />,
    );

    fireEvent.change(screen.getByLabelText(/商家名称/), {
      target: { value: "Amazon" },
    });
    fireEvent.change(screen.getByLabelText("商家网址"), {
      target: { value: "https://www.amazon.co.jp" },
    });
    fireEvent.change(screen.getByLabelText("备注（可选）"), {
      target: { value: "网购" },
    });

    expect(screen.getByLabelText(/商家名称/)).toHaveValue("Amazon");
    expect(screen.getByLabelText("商家网址")).toHaveValue(
      "https://www.amazon.co.jp",
    );
    expect(screen.getByLabelText("备注（可选）")).toHaveValue("网购");
  });

  it("从记一笔带来的关键词预填到商家名称", () => {
    render(
      <MerchantForm
        action={vi.fn()}
        fetchIconAction={vi.fn()}
        initialName="LIFE"
        ledgerId="ledger-1"
      />,
    );

    expect(screen.getByLabelText(/商家名称/)).toHaveValue("LIFE");
  });

  it("提交中禁用按钮并显示进度", () => {
    const { container } = render(
      <MerchantForm
        action={vi.fn()}
        fetchIconAction={vi.fn()}
        ledgerId="ledger-1"
        pending
      />,
    );

    expect(container.querySelector('button[type="submit"]')).toBeDisabled();
    expect(screen.getByRole("button", { name: "新增中…" })).toBeInTheDocument();
  });
  it("预填名称作为初值，可保存字段和分类修改后报告 dirty，全部还原恢复干净", () => {
    const dirty = vi.fn();
    render(
      <MerchantForm
        action={vi.fn()}
        fetchIconAction={vi.fn()}
        initialName="LIFE"
        ledgerId="ledger-1"
        id="merchant-create"
        onDirtyChange={dirty}
        tags={[
          {
            id: "market",
            icon: "supermarket",
            name: "超市",
            sort_order: 0,
            merchant_count: 0,
          },
        ]}
      />,
    );
    expect(dirty).toHaveBeenLastCalledWith(false);
    for (const [label, initial] of [
      [/商家名称/, "LIFE"],
      ["商家网址", ""],
      ["备注（可选）", ""],
    ] as const) {
      const field = screen.getByLabelText(label);
      fireEvent.change(field, { target: { value: "修改内容" } });
      expect(dirty).toHaveBeenLastCalledWith(true);
      fireEvent.change(field, { target: { value: initial } });
      expect(dirty).toHaveBeenLastCalledWith(false);
    }
    fireEvent.click(screen.getByRole("button", { name: "超市" }));
    expect(dirty).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "超市" }));
    expect(dirty).toHaveBeenLastCalledWith(false);
    expect(screen.getByLabelText(/商家名称/).closest("form")).toHaveAttribute(
      "id",
      "merchant-create",
    );
  });

  it("新增商家时可添加别名并选为显示名，与其他字段一起提交并算作修改", async () => {
    const dirty = vi.fn();
    render(
      <ConfirmDialogTestProviders>
        <MerchantForm
          action={vi.fn()}
          fetchIconAction={vi.fn()}
          initialName="LIFE"
          ledgerId="ledger-1"
          onDirtyChange={dirty}
        />
      </ConfirmDialogTestProviders>,
    );
    expect(screen.getByLabelText("显示名")).toHaveValue("LIFE");

    openMerchantDisplayNameDrawer();
    addMerchantAlias("来福");
    fireEvent.click(screen.getByRole("button", { name: "将来福设为展示名" }));
    fireEvent.click(screen.getByRole("button", { name: "确定" }));

    await waitFor(() =>
      expect(screen.getByLabelText("显示名")).toHaveValue("来福"),
    );
    expect(dirty).toHaveBeenLastCalledWith(true);
    expect(
      readMerchantAliasFormData(
        screen.getByLabelText(/商家名称/).closest("form") as HTMLFormElement,
      ),
    ).toEqual({
      addedAliases: ["来福"],
      archivedAliasIds: [],
      preferredAlias: "来福",
    });
  });
});

describe("MerchantForm 名称对上预设商家（#1505）", () => {
  const lawson = {
    aliases: ["罗森", "LAWSON"],
    iconUrl: null,
    key: "lawson",
    name: "ローソン",
    tagNames: ["便利店"],
    websiteUrl: "https://www.lawson.co.jp/",
  };
  const tags = [
    {
      id: "00000000-0000-4000-8000-000000000101",
      icon: "convenience-store",
      merchant_count: 0,
      name: "便利店",
      sort_order: 0,
    },
    {
      id: "00000000-0000-4000-8000-000000000102",
      icon: "supermarket",
      merchant_count: 0,
      name: "超市",
      sort_order: 1,
    },
  ];
  function renderWithPreset(action = vi.fn()) {
    const matchPresetAction = vi.fn(async (name: string) => ({
      exists: false,
      preset: name === "罗森" ? lawson : null,
    }));
    render(
      <ConfirmDialogTestProviders>
        <MerchantForm
          action={action}
          fetchIconAction={vi.fn()}
          initialName="罗森"
          ledgerId="ledger-1"
          matchPresetAction={matchPresetAction}
          tags={tags}
        />
      </ConfirmDialogTestProviders>,
    );
    return { matchPresetAction };
  }
  const findHint = () =>
    screen.findByRole("group", { name: "预设里有「ローソン」" });

  it("名称对上时在名称下方提醒，显示别名与分类", async () => {
    const { matchPresetAction } = renderWithPreset();

    const hint = await findHint();
    expect(hint).toHaveTextContent("罗森 · LAWSON · 便利店");
    expect(screen.getByRole("img", { name: "有预设商家" })).toBeInTheDocument();
    expect(matchPresetAction).toHaveBeenCalledWith("罗森");
  });

  it("填进表单：日文名、网址、别名与账本里同名的分类一起填好，不再提醒", async () => {
    renderWithPreset();
    fireEvent.click(
      within(await findHint()).getByRole("button", { name: "填进表单" }),
    );

    expect(screen.getByLabelText(/商家名称/)).toHaveValue("ローソン");
    expect(screen.getByLabelText("商家网址")).toHaveValue(
      "https://www.lawson.co.jp/",
    );
    const form = screen.getByLabelText(/商家名称/).closest("form")!;
    expect(readMerchantAliasFormData(form).addedAliases).toEqual([
      "罗森",
      "LAWSON",
    ]);
    expect(new FormData(form).getAll("tagIds")).toEqual([tags[0]!.id]);
    expect(
      screen.queryByRole("group", { name: "预设里有「ローソン」" }),
    ).toBeNull();
  });

  it("直接添加：提交表单时带上预设 key", async () => {
    const action = vi.fn();
    renderWithPreset(action);

    fireEvent.click(
      within(await findHint()).getByRole("button", { name: "直接添加" }),
    );

    await waitFor(() => expect(action).toHaveBeenCalled());
    expect((action.mock.lastCall?.[0] as FormData).get("presetKey")).toBe(
      "lawson",
    );
  });

  it("点 × 后不再提醒这家预设，名称显示可以新增", async () => {
    renderWithPreset();
    fireEvent.click(
      within(await findHint()).getByRole("button", { name: "不用预设" }),
    );

    expect(
      screen.queryByRole("group", { name: "预设里有「ローソン」" }),
    ).toBeNull();
    expect(screen.getByRole("img", { name: "可以新增" })).toBeInTheDocument();
  });

  function renderNameCheck(exists: boolean) {
    let resolve: (value: { exists: boolean; preset: null }) => void = () => {};
    const matchPresetAction = vi.fn(
      () =>
        new Promise<{ exists: boolean; preset: null }>((done) => {
          resolve = done;
        }),
    );
    render(
      <ConfirmDialogTestProviders>
        <MerchantForm
          action={vi.fn()}
          fetchIconAction={vi.fn()}
          ledgerId="ledger-1"
          matchPresetAction={matchPresetAction}
          tags={tags}
        />
      </ConfirmDialogTestProviders>,
    );
    fireEvent.change(screen.getByLabelText(/商家名称/), {
      target: { value: "711" },
    });
    return {
      finish: () => resolve({ exists, preset: null }),
      matchPresetAction,
    };
  }

  it("一输入名称就显示检查中，没有同名也没对上预设时显示绿色对号", async () => {
    const { finish, matchPresetAction } = renderNameCheck(false);

    expect(screen.getByRole("progressbar", { name: "检查中" })).toBeVisible();
    await waitFor(() => expect(matchPresetAction).toHaveBeenCalledWith("711"));
    finish();

    expect(
      await screen.findByRole("img", { name: "可以新增" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "保存商家" })).toBeEnabled();
  });

  it("账本里已有同名商家时直接提示，保存按钮不可点", async () => {
    const { finish, matchPresetAction } = renderNameCheck(true);
    await waitFor(() => expect(matchPresetAction).toHaveBeenCalled());
    finish();

    expect(
      await screen.findByRole("img", { name: "该商家已存在" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/商家名称/)).toHaveAccessibleDescription(
      "该商家已存在",
    );
    expect(screen.getByLabelText(/商家名称/)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("button", { name: "保存商家" })).toBeDisabled();
  });
});
