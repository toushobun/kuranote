"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import {
  defaultPickerPreferences,
  userErrorMessages,
  type PickerColumns,
  type PickerPreferences,
} from "internal/user";
import { useInstantSetting } from "lib/react/useInstantSetting";
import { OperationFeedback } from "molecules/ui/OperationFeedbackDialogs";
import type { PickerColumnsAction } from "types/user";

type PickerKind = "merchant" | "category" | "account";
/** 表单字段：columns = 每行显示数量，frequentCount = 顶部常用/推荐显示数量。 */
type PickerSettingField = "columns" | "frequentCount";

function usePickerSettingState<T extends number>(
  kind: PickerKind,
  field: PickerSettingField,
  initial: T,
  action?: PickerColumnsAction,
) {
  const [value, setValue] = useState(initial);
  const setting = useInstantSetting({
    apply: setValue,
    failureMessage: userErrorMessages.pickerColumnsUpdateFailed,
    submit: async (next) => {
      if (!action) return {};
      const data = new FormData();
      data.set("picker", kind);
      data.set(field, String(next));
      return action({}, data);
    },
    value,
  });

  return {
    value,
    // 单独渲染（测试、Storybook）没有 Action 时只切换显示，不提示保存成功。
    change: (next: T) => (action ? void setting.change(next) : setValue(next)),
    closeFeedback: setting.closeFeedback,
    feedback: setting.feedback,
    pending: setting.pending,
  };
}

type SettingState<T extends number> = ReturnType<
  typeof usePickerSettingState<T>
>;
type PickerState = {
  columns: SettingState<PickerColumns>;
  /** 类别（明细）抽屉没有常用段。 */
  frequentCount?: SettingState<number>;
};
type StateByKind = Record<PickerKind, PickerState>;
const PickerColumnsContext = createContext<StateByKind | null>(null);

export function PickerColumnsProvider({
  children,
  initialPreferences = defaultPickerPreferences,
  updateAction,
}: {
  children: ReactNode;
  initialPreferences?: Partial<PickerPreferences>;
  updateAction?: PickerColumnsAction;
}) {
  const initial = { ...defaultPickerPreferences, ...initialPreferences };
  const merchantColumns = usePickerSettingState(
    "merchant",
    "columns",
    initial.merchantPickerColumns,
    updateAction,
  );
  const merchantFrequent = usePickerSettingState(
    "merchant",
    "frequentCount",
    initial.frequentMerchantCount,
    updateAction,
  );
  const categoryColumns = usePickerSettingState(
    "category",
    "columns",
    initial.categoryPickerColumns,
    updateAction,
  );
  const accountColumns = usePickerSettingState(
    "account",
    "columns",
    initial.accountPickerColumns,
    updateAction,
  );
  const accountRecommended = usePickerSettingState(
    "account",
    "frequentCount",
    initial.recommendedAccountCount,
    updateAction,
  );
  const settings = [
    merchantColumns,
    merchantFrequent,
    categoryColumns,
    accountColumns,
    accountRecommended,
  ];

  return (
    <PickerColumnsContext.Provider
      value={{
        merchant: { columns: merchantColumns, frequentCount: merchantFrequent },
        category: { columns: categoryColumns },
        account: { columns: accountColumns, frequentCount: accountRecommended },
      }}
    >
      {children}
      {settings.map((setting, index) => (
        <OperationFeedback
          // 五个设置固定顺序，索引即身份。
          key={index}
          aboveModal
          feedback={setting.feedback}
          onClose={setting.closeFeedback}
        />
      ))}
    </PickerColumnsContext.Provider>
  );
}

/** 选择抽屉的每行显示数量与顶部常用/推荐显示数量。 */
export function usePickerColumns(kind: PickerKind) {
  const context = useContext(PickerColumnsContext);
  // 单独渲染的组件测试和 Storybook 不需要调用服务端 Action。
  const standaloneColumns = usePickerSettingState(
    kind,
    "columns",
    defaultPickerPreferences[`${kind}PickerColumns`],
  );
  const standaloneFrequent = usePickerSettingState(
    kind,
    "frequentCount",
    kind === "account"
      ? defaultPickerPreferences.recommendedAccountCount
      : defaultPickerPreferences.frequentMerchantCount,
  );
  const state: PickerState = context?.[kind] ?? {
    columns: standaloneColumns,
    frequentCount: kind === "category" ? undefined : standaloneFrequent,
  };
  const frequent = state.frequentCount;

  return {
    columns: state.columns.value,
    changeColumns: state.columns.change,
    pending: state.columns.pending || Boolean(frequent?.pending),
    frequentCount: frequent?.value,
    changeFrequentCount: frequent?.change,
  };
}
