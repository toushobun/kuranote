"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import {
  defaultPickerColumns,
  userErrorMessages,
  type PickerColumns,
} from "internal/user";
import { useInstantSetting } from "lib/react/useInstantSetting";
import { OperationFeedback } from "molecules/ui/OperationFeedbackDialogs";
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
      if (!action) return {};
      const data = new FormData();
      data.set("picker", kind);
      data.set("columns", String(next));
      return action({}, data);
    },
    value: columns,
  });

  return {
    columns,
    // 单独渲染（测试、Storybook）没有 Action 时只切换显示，不提示保存成功。
    changeColumns: (next: PickerColumns) =>
      action ? void setting.change(next) : setColumns(next),
    closeFeedback: setting.closeFeedback,
    feedback: setting.feedback,
    pending: setting.pending,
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
      <OperationFeedback
        aboveModal
        feedback={merchant.feedback}
        onClose={merchant.closeFeedback}
      />
      <OperationFeedback
        aboveModal
        feedback={category.feedback}
        onClose={category.closeFeedback}
      />
      <OperationFeedback
        aboveModal
        feedback={account.feedback}
        onClose={account.closeFeedback}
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
