import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import { routerMock } from "test/mocks/navigation";

import { cardEntry, recurringLookups } from "../recurringFixtures";
import type { RecurringEntryDraft } from "./RecurringEntryEditor";
import { RecurringScheduleForm } from "./RecurringScheduleForm";

function Harness({
  previewAction,
  saveAction,
}: {
  previewAction: (schedule: unknown) => Promise<string[]>;
  saveAction: (id: string | null, input: unknown) => Promise<object>;
}) {
  const [draft, setDraft] = useState<RecurringEntryDraft>({
    dueAction: cardEntry.dueAction,
    schedule: cardEntry.schedule,
    template: cardEntry.template,
  });
  return (
    <RecurringScheduleForm
      deleteAction={vi.fn(async () => ({}))}
      draft={{ ...draft, template: cardEntry.template }}
      entry={cardEntry}
      lookups={recurringLookups}
      onChange={setDraft}
      onEditContent={vi.fn()}
      previewAction={previewAction}
      saveAction={saveAction}
      today="2026-12-23"
    />
  );
}

function renderForm() {
  const previewAction = vi.fn(async () => ["2026-12-28", "2027-01-27"]);
  const saveAction = vi.fn(async () => ({ success: "ok" }));
  render(<Harness previewAction={previewAction} saveAction={saveAction} />, {
    wrapper: ConfirmDialogTestProviders,
  });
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
        dueAction: "remind",
        schedule: expect.objectContaining({ frequency: "weekly", weekday: 3 }),
        template: cardEntry.template,
      }),
    );
    expect(routerMock.push).toHaveBeenCalledWith("/recurring");
  });
});
