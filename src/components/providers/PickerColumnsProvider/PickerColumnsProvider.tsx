"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import {
  defaultPickerColumns,
  userErrorMessages,
  type PickerColumns,
} from "internal/user";
import { useInstantSetting } from "lib/react/useInstantSetting";
import { ActionFailureFeedback } from "molecules/ui/OperationFeedbackDialogs";
import type { PickerColumnsAction } from "types/user";

type PickerKind = "merchant" | "category" | "account";

function usePickerColumnState(
  kind: PickerKind,
  initial: PickerColumns,
  action?: PickerColumnsAction,
) {
  const [columns, setColumns] = useState(initial);
  const setting = useInstantSetting({
    apply: setColumns,
    failureMessage: userErrorMessages.pickerColumnsUpdateFailed,
    submit: async (next) => {
      if (!action) return;
      const data = new FormData();
      data.set("picker", kind);
      data.set("columns", String(next));
      return action({}, data);
    },
    value: columns,
  });

  return {
    columns,
    changeColumns: (next: PickerColumns) =>
      void setting.change(next, String(next)),
    pending: setting.pending,
    failure: setting.failure,
  };
}

type ColumnState = ReturnType<typeof usePickerColumnState>;
type ColumnsByKind = Record<PickerKind, ColumnState>;
const PickerColumnsContext = createContext<ColumnsByKind | null>(null);

export function PickerColumnsProvider({
  children,
  initialMerchantColumns = defaultPickerColumns,
  initialCategoryColumns = defaultPickerColumns,
  initialAccountColumns = defaultPickerColumns,
  updateAction,
}: {
  children: ReactNode;
  initialMerchantColumns?: PickerColumns;
  initialCategoryColumns?: PickerColumns;
  initialAccountColumns?: PickerColumns;
  updateAction?: PickerColumnsAction;
}) {
  const merchant = usePickerColumnState(
    "merchant",
    initialMerchantColumns,
    updateAction,
  );
  const category = usePickerColumnState(
    "category",
    initialCategoryColumns,
    updateAction,
  );
  const account = usePickerColumnState(
    "account",
    initialAccountColumns,
    updateAction,
  );

  return (
    <PickerColumnsContext.Provider value={{ merchant, category, account }}>
      {children}
      <ActionFailureFeedback
        state={merchant.failure}
        title={userErrorMessages.pickerColumnsUpdateFailed}
      />
      <ActionFailureFeedback
        state={category.failure}
        title={userErrorMessages.pickerColumnsUpdateFailed}
      />
      <ActionFailureFeedback
        state={account.failure}
        title={userErrorMessages.pickerColumnsUpdateFailed}
      />
    </PickerColumnsContext.Provider>
  );
}

export function usePickerColumns(kind: PickerKind) {
  const context = useContext(PickerColumnsContext);
  // 单独渲染的组件测试和 Storybook 不需要调用服务端 Action。
  const standalone = usePickerColumnState(kind, defaultPickerColumns);
  return context?.[kind] ?? standalone;
}
