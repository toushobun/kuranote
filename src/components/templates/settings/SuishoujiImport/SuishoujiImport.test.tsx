import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => import("test/mocks/navigation"));
vi.mock(
  "lib/supabase/client",
  () => import("test/mocks/importJobStorageClient"),
);

import {
  createImportJobActionMocks,
  importJobStorageUploadMock,
} from "test/mocks/importJobStorageClient";
import { buildSuishoujiXlsx } from "test/mocks/suishouji";
import type { PrepareImportMerchantMergesAction } from "types/dataImport";
import type { LoadDailyTransferRate } from "lib/api/dailyExchangeRate";

import { SuishoujiImportTemplate } from "./SuishoujiImport";

async function selectFile(sheets: Parameters<typeof buildSuishoujiXlsx>[0]) {
  const file = new File([await buildSuishoujiXlsx(sheets)], "随手记.xlsx");
  fireEvent.change(screen.getByLabelText("选择文件"), {
    target: { files: [file] },
  });
  return screen.findByText("可以导入");
}

const loadDailyRate = vi.fn<LoadDailyTransferRate>(async () => ({
  rate: 0.0465,
  rateDate: "2026-12-01",
}));

const prepareMerges = vi.fn<PrepareImportMerchantMergesAction>(
  async () => ({}),
);

function renderTemplate() {
  const actions = createImportJobActionMocks();
  render(
    <SuishoujiImportTemplate
      {...actions}
      knownMerchantNames={["肯德基", "西松屋"]}
      ledgerId="ledger-1"
      ledgerMerchantNames={["西松屋"]}
      loadDailyRate={loadDailyRate}
      prepareMerchantMergesAction={prepareMerges}
    />,
  );
  return actions;
}

type UploadedEntry = {
  rowOrigins: { rowNumber: number; sheetLabel: string }[] | null;
  unit: {
    group?: { items: { merchantName: string | null; note: string | null }[] };
    row?: { targetAmount?: number | null };
  };
};

/** 等开始导入完成后，读出上传的 `units.json` 里的单元。 */
async function importedEntries(actions: ReturnType<typeof renderTemplate>) {
  await waitFor(() => expect(actions.startJobAction).toHaveBeenCalled());
  const call = importJobStorageUploadMock.mock.calls.find((args: unknown[]) =>
    String(args[0]).endsWith("/units.json"),
  ) as unknown as [string, Blob];
  return (JSON.parse(await call[1].text()) as { units: UploadedEntry[] }).units;
}

async function importedUnits(actions: ReturnType<typeof renderTemplate>) {
  return (await importedEntries(actions)).map((entry) => entry.unit);
}

describe("SuishoujiImportTemplate", () => {
  beforeEach(() => {
    importJobStorageUploadMock.mockClear();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 202 })),
    );
  });

  it("检查后显示各表笔数、提醒与商家分类计数", async () => {
    renderTemplate();
    await selectFile({
      支出: [
        { 商家: "711" },
        { 备注: "肯德基" },
        { 备注: "新天地，雪糕" },
        { 项目: "旅行" },
      ],
      负债变更: [{ 账户1: "📒 JCB" }],
    });

    expect(screen.getByText("支出 4 笔 · 余额变更 1 笔")).toBeInTheDocument();
    expect(
      screen.getByText(
        "「负债变更」按余额变更导入；随手记里欠款为正数，本应用里欠款为负数，会反号导入",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "写进备注" })).toBeChecked();
    expect(
      screen.getByText("其中 1 笔的备注里可能有商家，点「调整」确认"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radiogroup", { name: "没有商家的 2 笔" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "「📒 JCB」的账户类型" }),
    ).toHaveTextContent("信用卡");
  });

  it("在抽屉里勾选备注商家后按商家导入，没商家的记为无商家", async () => {
    const action = renderTemplate();
    await selectFile({
      支出: [{ 备注: "肯德基" }, { 备注: "新天地，雪糕" }, {}],
    });

    fireEvent.click(
      screen.getByRole("button", { name: "从备注识别出商家：调整" }),
    );
    const drawer = await screen.findByRole("dialog");
    fireEvent.click(
      within(drawer).getByRole("checkbox", { name: "把「新天地」当作商家" }),
    );
    fireEvent.click(within(drawer).getByRole("button", { name: "确定" }));
    fireEvent.click(await screen.findByRole("button", { name: "开始导入" }));

    expect(
      (await importedUnits(action)).map((unit) => [
        unit.group?.items[0]?.merchantName,
        unit.group?.items[0]?.note,
      ]),
    ).toEqual([
      ["肯德基", null],
      ["新天地", "雪糕"],
      [null, null],
    ]);
  });

  it("选择去文件里补商家时列出没有商家的行，不能开始导入", async () => {
    const action = renderTemplate();
    await selectFile({ 支出: [{ 商家: "711" }, { 备注: "" }] });

    fireEvent.click(
      screen.getByRole("radio", { name: "先不导入，我去文件里补上商家" }),
    );

    expect(screen.getByText("支出 第 3 行")).toBeInTheDocument();
    const button = screen.getByRole("button", {
      name: "补完商家后重新选择文件",
    });
    expect(button).toBeDisabled();
    expect(action.createJobAction).not.toHaveBeenCalled();
  });

  it("有照片时可以选择不导入照片", async () => {
    renderTemplate();
    await selectFile({ 支出: [{ 商家: "711", photos: 2 }] });

    const photoSwitch = screen.getByRole("switch", { name: "一起导入照片" });
    expect(photoSwitch).toBeChecked();
    expect(
      screen.getByText("文件里有 2 张照片，导入需要更久"),
    ).toBeInTheDocument();
    fireEvent.click(photoSwitch);
    expect(photoSwitch).not.toBeChecked();
  });

  it("选择不导入「项目」时备注里不写项目", async () => {
    const action = renderTemplate();
    await selectFile({ 支出: [{ 商家: "711", 备注: "午饭", 项目: "旅行" }] });

    expect(screen.getByText("有 1 笔填了「项目」")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "不导入" }));
    fireEvent.click(screen.getByRole("button", { name: "开始导入" }));

    expect((await importedUnits(action))[0]?.group?.items[0]?.note).toBe(
      "午饭",
    );
  });

  it("跨币种转账按当天汇率算出到账金额后导入", async () => {
    const action = renderTemplate();
    await selectFile({
      支出: [{ 商家: "711", 支出账户: "微信", 账户币种: "CNY" }],
      转账: [
        {
          日期: "2026-08-04 13:51:51",
          转出账户: "现金",
          转入账户: "微信",
          金额: 64900,
        },
      ],
    });

    expect(loadDailyRate).toHaveBeenCalledWith(
      { date: "2026-08-04", from: "JPY", to: "CNY" },
      expect.anything(),
    );
    expect(screen.getByText(/到账 .*3,017\.85/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "开始导入" }));

    expect((await importedUnits(action))[1]?.row?.targetAmount).toBe(3017.85);
  });

  it("查不到汇率时不能开始导入", async () => {
    loadDailyRate.mockResolvedValueOnce({ rate: null, rateDate: null });
    renderTemplate();
    await selectFile({
      支出: [{ 商家: "711", 支出账户: "微信", 账户币种: "CNY" }],
      转账: [{ 转出账户: "现金", 转入账户: "微信" }],
    });

    expect(
      screen.getByText("查不到汇率，请重新选择文件再试"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "开始导入" })).toBeDisabled();
  });

  it("没有照片时不显示照片开关", async () => {
    renderTemplate();
    await selectFile({ 支出: [{ 商家: "711" }] });

    expect(
      screen.queryByRole("switch", { name: "一起导入照片" }),
    ).not.toBeInTheDocument();
  });

  it("不是随手记文件时显示错误", async () => {
    renderTemplate();
    fireEvent.change(screen.getByLabelText("选择文件"), {
      target: { files: [new File(["x"], "a.xlsx")] },
    });

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("写法相近的商家默认不合并；勾选后用选中的名称导入并先准备别名", async () => {
    prepareMerges.mockClear();
    const action = renderTemplate();
    await selectFile({
      支出: [{ 商家: "西松屋1" }, { 商家: "西松屋2" }, { 商家: "711" }],
    });

    expect(screen.getByText("可以合并成一个商家导入")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "写法相近的商家：调整" }),
    );
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: "合并 西松屋、西松屋1、西松屋2",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "确定" }));
    expect(await screen.findByText("已合并 1 组")).toBeInTheDocument();

    fireEvent.click(await screen.findByRole("button", { name: "开始导入" }));
    const units = await importedUnits(action);
    expect(prepareMerges).toHaveBeenCalledWith([
      { aliases: ["西松屋1", "西松屋2"], name: "西松屋" },
    ]);
    expect(
      units.flatMap(
        (unit) => unit.group?.items.map((item) => item.merchantName) ?? [],
      ),
    ).toEqual(["西松屋", "西松屋", "711"]);
  });

  it("准备合并商家失败时不开始导入", async () => {
    prepareMerges.mockResolvedValueOnce({ error: "商家准备失败" });
    const action = renderTemplate();
    await selectFile({ 支出: [{ 商家: "西松屋1" }, { 商家: "西松屋2" }] });
    fireEvent.click(
      screen.getByRole("button", { name: "写法相近的商家：调整" }),
    );
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: "合并 西松屋、西松屋1、西松屋2",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "确定" }));
    fireEvent.click(await screen.findByRole("button", { name: "开始导入" }));

    expect(await screen.findByText("商家准备失败")).toBeInTheDocument();
    expect(action.createJobAction).not.toHaveBeenCalled();
  });

  it("上传内容带上随手记原文件的表名与行号，失败时按原文件显示", async () => {
    const action = renderTemplate();
    await selectFile({ 支出: [{ 商家: "711" }] });
    fireEvent.click(screen.getByRole("button", { name: "开始导入" }));

    expect((await importedEntries(action))[0]?.rowOrigins).toEqual([
      { rowNumber: 2, sheetLabel: "支出" },
    ]);
  });
});
