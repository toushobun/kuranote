"use client";

import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  defaultPickerColumns,
  userErrorMessages,
  type PickerColumns,
} from "internal/user";
import { ActionFailureFeedback } from "molecules/ui/OperationFeedbackDialogs";
import type { PickerColumnsAction, PickerColumnsActionState } from "types/user";

type PickerKind = "merchant" | "category" | "account";

function usePickerColumnState(
  kind: PickerKind,
  initial: PickerColumns,
  action?: PickerColumnsAction,
) {
  const [columns, setColumns] = useState(initial);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<PickerColumnsActionState>({});
  const busy = useRef(false);

  async function changeColumns(next: PickerColumns) {
    if (busy.current || next === columns) return;
    setColumns(next);
    if (!action) return;

    busy.current = true;
    setPending(true);
    setFailure({});
    const data = new FormData();
    data.set("picker", kind);
    data.set("columns", String(next));
    try {
      const result = await action({}, data);
      if (result.error) {
        setColumns(columns);
        setFailure(result);
      }
    } catch {
      setColumns(columns);
      setFailure({
        error: userErrorMessages.pickerColumnsUpdateFailed,
        errorKey: crypto.randomUUID(),
      });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return { columns, changeColumns, pending, failure };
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
