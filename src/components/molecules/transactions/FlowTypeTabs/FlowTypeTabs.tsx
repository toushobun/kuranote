"use client";

import { transactionFlowLabels } from "config/transactionMessages";
import { SegmentTabs } from "molecules/ui/SegmentTabs";
import { pillSegmentTabsSx } from "molecules/ui/segmentTabsStyles";
import { transactionFlowColors } from "theme/transactionColors";
import type { TransactionType } from "types/transactions";

type FlowTypeTabsProps = {
  ariaLabel: string;
  onChange: (value: TransactionType) => void;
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
  onChange,
  value,
}: FlowTypeTabsProps) {
  const colors = transactionFlowColors[value];

  return (
    <SegmentTabs
      ariaLabel={ariaLabel}
      items={flowTabItems}
      onChange={(nextValue) => {
        if (isFlowType(nextValue)) onChange(nextValue);
      }}
      sx={[
        pillSegmentTabsSx,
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
