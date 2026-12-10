"use client";
import { useState } from "react";
import type { FlowMerchant } from "organisms/transactions/MerchantStep/MerchantStep.types";
import { useReceiptCreation } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";

/** 已有商家选中后关闭；新增成功则回填并保留选择器。 */
export function useReceiptMerchantPicker(
  onSelect: (merchant: FlowMerchant) => void,
) {
  const creation = useReceiptCreation();
  const [open, setOpen] = useState(false);
  function selectMerchant(merchant: FlowMerchant) {
    onSelect(merchant);
    setOpen(false);
  }
  return {
    open,
    openPicker: () => setOpen(true),
    closePicker: () => setOpen(false),
    selectMerchant,
    onAddMerchant: creation?.addMerchant
      ? (name?: string, initialTagIds?: string[]) =>
          creation.addMerchant?.(onSelect, name, initialTagIds)
      : undefined,
    suspended: !!creation?.editor,
  };
}
