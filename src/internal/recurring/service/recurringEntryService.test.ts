import { describe, expect, it, vi } from "vitest";

import type { RecurringEntryInput } from "internal/recurring/entity/recurringEntry";
import type { RecurringEntryRepository } from "internal/recurring/repository/recurringEntryRepository";

import {
  createRecurringEntryService,
  recurringTemplateReferences,
} from "./recurringEntryService";

const input: RecurringEntryInput = {
  autoTime: "12:00",
  dueAction: "auto",
  enabled: true,
  name: null,
  schedule: {
    dayOfMonth: 27,
    dayRule: "fixed",
    endDate: null,
    frequency: "monthly",
    holidayCountry: "jp",
    holidayShift: "next",
    month: null,
    startDate: "2026-12-01",
    weekday: null,
  },
  template: {
    items: [{ amount: 3260, categoryId: "category-1", specialStatus: null }],
    merchantId: "merchant-1",
    note: null,
    payments: [{ accountId: "account-1", amount: null }],
    type: "expense",
  },
};

function service(referencesAvailable: boolean) {
  const repository = {
    create: vi.fn(async () => "entry-1"),
    referencesAvailable: vi.fn(async () => referencesAvailable),
  } as unknown as RecurringEntryRepository;
  return {
    repository,
    service: createRecurringEntryService({
      currentLedger: { currentUserRole: "owner", id: "ledger-1" } as never,
      isRestDay: () => false,
      repository,
      userId: "user-1",
    }),
  };
}

describe("recurringEntryService", () => {
  it("自动记下用了已删除的分类等时不能保存", async () => {
    const { repository, service: s } = service(false);
    await expect(s.create(input)).rejects.toThrow(
      "内容里有已删除的分类、账户或商家，请重新选择。",
    );
    expect(repository.referencesAvailable).toHaveBeenCalledWith("ledger-1", {
      accountIds: ["account-1"],
      categoryIds: ["category-1"],
      merchantIds: ["merchant-1"],
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("提醒我记账不检查（记账时再选）", async () => {
    const { repository, service: s } = service(false);
    await expect(s.create({ ...input, dueAction: "remind" })).resolves.toBe(
      "entry-1",
    );
    expect(repository.referencesAvailable).not.toHaveBeenCalled();
  });

  it("待输入的分类不算在用到的分类里", () => {
    expect(
      recurringTemplateReferences({
        ...input.template,
        items: [{ amount: null, categoryId: null, specialStatus: null }],
      } as RecurringEntryInput["template"]).categoryIds,
    ).toEqual([]);
  });
});
