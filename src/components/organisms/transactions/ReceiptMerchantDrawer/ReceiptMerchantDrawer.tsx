"use client";
import { useState } from "react";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";
import { routePaths } from "config/paths";
import { usePickerColumns } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import { translate } from "i18n/translate";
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
  "onSelect" | "onAddMerchant" | "columns" | "frequentCount"
> & {
  picker: ReturnType<typeof useReceiptMerchantPicker>;
}) {
  const [managing, setManaging] = useState(false);
  const {
    columns,
    pending,
    changeColumns,
    frequentCount,
    changeFrequentCount,
  } = usePickerColumns("merchant");
  return (
    <TransactionBottomEditorDrawer
      open={picker.open}
      height="84dvh"
      suspended={picker.suspended}
      title={translate("transactionStepFlow.flow.merchantPickerTitle")}
      pickerSettings={{
        columns,
        pending,
        onColumnsChange: changeColumns,
        ...(frequentCount !== undefined && changeFrequentCount
          ? {
              frequentCount: {
                label: translate(
                  "transactionStepFlow.pickerDrawer.frequentMerchantCount",
                ),
                value: frequentCount,
                onChange: changeFrequentCount,
              },
            }
          : {}),
        actions: [
          {
            label: translate(
              "transactionStepFlow.pickerDrawer.manageMerchants",
            ),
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
        frequentCount={frequentCount}
        onSelect={picker.selectMerchant}
        onAddMerchant={picker.onAddMerchant}
      />
      {managing && (
        <EmbeddedPageOverlay
          href={routePaths.merchants}
          title={translate("transactionStepFlow.pickerDrawer.manageMerchants")}
          loadingLabel={translate(
            "transactionStepFlow.pickerDrawer.managementLoading",
          )}
          onClose={() => setManaging(false)}
        />
      )}
    </TransactionBottomEditorDrawer>
  );
}
