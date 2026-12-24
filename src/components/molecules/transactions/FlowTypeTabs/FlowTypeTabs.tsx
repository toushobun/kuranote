"use client";

import { transactionFlowLabels } from "config/transactionMessages";
import { SegmentTabs } from "molecules/ui/SegmentTabs";
import { pillSegmentTabsSx } from "molecules/ui/segmentTabsStyles";
import { transactionFlowColors } from "theme/transactionColors";
import type { TransactionType } from "types/transactions";

type FlowTypeTabsProps = {
  ariaLabel: string;
  /** 加载画面里显示同一个切换但不能点。 */
  disabled?: boolean;
  onChange?: (value: TransactionType) => void;
  value: TransactionType;
};

const flowTypes = [
  "expense",
  "income",
] as const satisfies readonly TransactionType[];

const flowTabItems = flowTypes.map((flowType) => ({
  label: transactionFlowLabels[flowType],
  value: flowType,
}));

function isFlowType(value: string): value is TransactionType {
  return (flowTypes as readonly string[]).includes(value);
}

/** 「支出 | 收入」切换：胶囊样式，选中项用该方向的收支颜色。 */
export function FlowTypeTabs({
  ariaLabel,
  disabled = false,
  onChange,
  value,
}: FlowTypeTabsProps) {
  const colors = transactionFlowColors[value];

  return (
    <SegmentTabs
      ariaLabel={ariaLabel}
      items={flowTabItems}
      onChange={(nextValue) => {
        if (isFlowType(nextValue)) onChange?.(nextValue);
      }}
      sx={[
        pillSegmentTabsSx,
        // 不能点但样子不变（不画禁用的灰框）。
        disabled && { pointerEvents: "none" },
        {
          "& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover":
            {
              backgroundColor: colors.background,
              color: colors.text,
            },
        },
      ]}
      value={value}
    />
  );
}
