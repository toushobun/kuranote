"use client";
import { useState } from "react";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";
import { routePaths } from "config/paths";
import { usePickerColumns } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import {
  flowMessages as m,
  pickerDrawerMessages,
} from "config/transactionStepFlowMessages";
import { EmbeddedPageOverlay } from "molecules/ui/EmbeddedPageOverlay/EmbeddedPageOverlay";
import { TransactionBottomEditorDrawer } from "molecules/transactions/TransactionBottomEditorDrawer/TransactionBottomEditorDrawer";
import { MerchantStep } from "organisms/transactions/MerchantStep/MerchantStep";
import type { useReceiptMerchantPicker } from "./useReceiptMerchantPicker";
import type { MerchantStepProps } from "organisms/transactions/MerchantStep/MerchantStep.types";

/** 新增与编辑小票使用同一个商家抽屉，保留底层小票和新增弹层期间的搜索状态。 */
export function ReceiptMerchantDrawer({
  picker,
  ...selection
}: Omit<
  MerchantStepProps,
  "onSelect" | "onAddMerchant" | "columns" | "onActiveTagChange"
> & {
  picker: ReturnType<typeof useReceiptMerchantPicker>;
}) {
  const [activeTagId, setActiveTagId] = useState<string>();
  const [managing, setManaging] = useState(false);
  const { columns, pending, changeColumns } = usePickerColumns("merchant");
  return (
    <TransactionBottomEditorDrawer
      open={picker.open}
      height="84dvh"
      suspended={picker.suspended}
      title={m.merchantPickerTitle}
      pickerSettings={{
        columns,
        pending,
        onColumnsChange: changeColumns,
        actions: [
          ...(picker.onAddMerchant
            ? [
                {
                  label: m.addMerchant,
                  icon: <StorefrontOutlinedIcon />,
                  onClick: () =>
                    picker.onAddMerchant?.(
                      undefined,
                      activeTagId ? [activeTagId] : [],
                    ),
                },
              ]
            : []),
          ...(selection.onAddPresets
            ? [
                {
                  label: m.presets,
                  icon: <AutoAwesomeOutlinedIcon />,
                  onClick: selection.onAddPresets,
                },
              ]
            : []),
          {
            label: pickerDrawerMessages.manageMerchants,
            icon: <ListAltOutlinedIcon />,
            onClick: () => setManaging(true),
          },
        ],
      }}
      onClose={picker.closePicker}
    >
      <MerchantStep
        {...selection}
        columns={columns}
        onActiveTagChange={setActiveTagId}
        onSelect={picker.selectMerchant}
        onAddMerchant={picker.onAddMerchant}
      />
      {managing && (
        <EmbeddedPageOverlay
          href={routePaths.merchants}
          title={pickerDrawerMessages.manageMerchants}
          loadingLabel={pickerDrawerMessages.managementLoading}
          onClose={() => setManaging(false)}
        />
      )}
    </TransactionBottomEditorDrawer>
  );
}
