import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import { routerMock } from "test/mocks/navigation";

import { cardEntry, draftOf, recurringLookups } from "../recurringFixtures";
import type { RecurringEntryDraft } from "./RecurringEntryEditor";
import { RecurringScheduleForm } from "./RecurringScheduleForm";

function Harness({
  initial,
  isNew,
  previewAction,
  saveAction,
}: {
  initial: RecurringEntryDraft;
  isNew: boolean;
  previewAction: (schedule: unknown) => Promise<string[]>;
  saveAction: (id: string | null, input: unknown) => Promise<object>;
}) {
  const [draft, setDraft] = useState<RecurringEntryDraft>(initial);
  return (
    <RecurringScheduleForm
      deleteAction={vi.fn(async () => ({}))}
      draft={draft}
      initialDraft={initial}
      entry={isNew ? null : cardEntry}
      lookups={recurringLookups}
      onChange={setDraft}
      onEditContent={vi.fn()}
      previewAction={previewAction}
      saveAction={saveAction}
      today="2026-12-23"
    />
  );
}

function renderForm({
  initial = draftOf(cardEntry),
  isNew = false,
}: { initial?: RecurringEntryDraft; isNew?: boolean } = {}) {
  const previewAction = vi.fn(async () => ["2026-12-28", "2027-01-27"]);
  const saveAction = vi.fn(async () => ({ success: "ok" }));
  render(
    <Harness
      initial={initial}
      isNew={isNew}
      previewAction={previewAction}
      saveAction={saveAction}
    />,
    { wrapper: ConfirmDialogTestProviders },
  );
  return { previewAction, saveAction };
}

describe("RecurringScheduleForm", () => {
  it("显示规则与接下来的日期", async () => {
    renderForm();
    expect(screen.getByText("27 日 · 遇休息日顺延")).toBeVisible();
    expect(await screen.findByText("12月28日（周一）")).toBeVisible();
    expect(screen.getByText("2027年1月27日（周三）")).toBeVisible();
  });

  it("日期抽屉点确定才生效，改完重新计算接下来的日期", async () => {
    const { previewAction } = renderForm();
    await userEvent.click(screen.getByRole("button", { name: /^日期/ }));
    const drawer = await screen.findByRole("presentation");
    await userEvent.click(within(drawer).getByRole("button", { name: "月末" }));
    await userEvent.click(within(drawer).getByRole("button", { name: "提前" }));
    expect(screen.getByText("27 日 · 遇休息日顺延")).toBeInTheDocument();
    await userEvent.click(within(drawer).getByRole("button", { name: "确定" }));
    expect(await screen.findByText("月末 · 遇休息日提前")).toBeVisible();
    await waitFor(() =>
      expect(previewAction).toHaveBeenLastCalledWith(
        expect.objectContaining({ dayOfMonth: 31, holidayShift: "previous" }),
      ),
    );
  });

  it("改成每周并保存", async () => {
    const { saveAction } = renderForm();
    await userEvent.click(screen.getByRole("button", { name: /^重复/ }));
    await userEvent.click(await screen.findByRole("button", { name: "每周" }));
    expect(await screen.findByText("周三 · 遇休息日顺延")).toBeVisible();
    await userEvent.click(await screen.findByRole("button", { name: "保存" }));
    await waitFor(() =>
      expect(saveAction).toHaveBeenCalledWith(cardEntry.id, {
        autoTime: "12:00",
        dueAction: "remind",
        enabled: true,
        name: null,
        schedule: expect.objectContaining({ frequency: "weekly", weekday: 3 }),
        template: cardEntry.template,
      }),
    );
    expect(routerMock.push).toHaveBeenCalledWith("/recurring?done=saved");
  });

  it("可以起名字、关掉，自动记下时选记账时间", async () => {
    const { saveAction } = renderForm();
    await userEvent.click(screen.getByRole("button", { name: /^名称/ }));
    const input = await screen.findByRole("textbox", { name: "名称" });
    await userEvent.type(input, "信用卡还款");
    await userEvent.click(screen.getByRole("button", { name: "确定" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("信用卡还款")).toBeVisible();

    await userEvent.click(screen.getByRole("switch", { name: "启用" }));

    expect(screen.queryByRole("button", { name: /^记账时间/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /^到期时/ }));
    await userEvent.click(
      await screen.findByRole("button", { name: "自动记下" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: /^记账时间/ }),
    );
    await userEvent.click(await screen.findByRole("button", { name: "18:00" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("18:00")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() =>
      expect(saveAction).toHaveBeenCalledWith(
        cardEntry.id,
        expect.objectContaining({
          autoTime: "18:00",
          dueAction: "auto",
          enabled: false,
          name: "信用卡还款",
        }),
      ),
    );
  });

  it("没改过直接返回，不问是否保存", async () => {
    renderForm({
      initial: { ...draftOf(cardEntry), template: null },
      isNew: true,
    });
    await userEvent.click(screen.getByRole("link", { name: "返回定期记账" }));
    expect(screen.queryByText("尚未保存")).toBeNull();
  });

  it("自动记下时内容要填完整", async () => {
    const { saveAction } = renderForm({
      initial: {
        ...draftOf(cardEntry),
        dueAction: "auto",
        template:
          cardEntry.template.type === "transfer"
            ? { ...cardEntry.template, transferAmount: 0 }
            : cardEntry.template,
      },
    });
    await userEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(
      await screen.findByText("自动记下要把金额和明细都填好。"),
    ).toBeVisible();
    expect(saveAction).not.toHaveBeenCalled();
  });

  it("新增时没设内容不能保存", async () => {
    const { saveAction } = renderForm({
      initial: { ...draftOf(cardEntry), template: null },
      isNew: true,
    });
    await userEvent.click(screen.getByRole("button", { name: "设置记账内容" }));
    await userEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(await screen.findByText("请先设置记账内容。")).toBeVisible();
    expect(saveAction).not.toHaveBeenCalled();
  });
});
