"use client";

import Button from "@mui/material/Button";

import { flowMessages as m } from "config/transactionStepFlowMessages";

/** 记一笔标题栏右边的「切换方式」；加载画面里也直接显示。 */
export function EntryMethodSwitchButton({
  disabled = false,
  onClick,
}: {
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <Button disabled={disabled} onClick={onClick} size="small">
      {m.switchMethod}
    </Button>
  );
}
