"use client";
import { useState } from "react";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";
import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { usePickerColumns } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import { EmbeddedPageOverlay } from "molecules/ui/EmbeddedPageOverlay/EmbeddedPageOverlay";
import { TransactionBottomEditorDrawer } from "molecules/transactions/TransactionBottomEditorDrawer/TransactionBottomEditorDrawer";
import { AccountStep } from "organisms/transactions/AccountStep/AccountStep";
import type { AccountStepProps } from "organisms/transactions/AccountStep/AccountStep.types";

/**
 * 小票（收支、账户周转）的选账户抽屉：头部设置可打开账户管理（叠在记账页上，草稿不丢）
 * 与切换每行个数，和选商家抽屉一致；新增账户统一在账户管理页，没有可选账户时空状态保留新增入口。
 */
export function ReceiptAccountDrawer({
  open,
  suspended,
  title,
  onClose,
  ...step
}: Omit<AccountStepProps, "columns" | "recommendedCount"> & {
  open: boolean;
  suspended?: boolean;
  title: string;
  onClose: () => void;
}) {
  const [managing, setManaging] = useState(false);
  const {
    columns,
    pending,
    changeColumns,
    frequentCount,
    changeFrequentCount,
  } = usePickerColumns("account");
  return (
    <TransactionBottomEditorDrawer
      open={open}
      height="84dvh"
      suspended={suspended}
      title={title}
      pickerSettings={{
        columns,
        pending,
        onColumnsChange: changeColumns,
        ...(frequentCount !== undefined && changeFrequentCount
          ? {
              frequentCount: {
                label: translate(
                  "transactionStepFlow.pickerDrawer.recommendedAccountCount",
                ),
                value: frequentCount,
                onChange: changeFrequentCount,
              },
            }
          : {}),
        actions: [
          {
            label: translate("transactionStepFlow.pickerDrawer.manageAccounts"),
            icon: <ListAltOutlinedIcon />,
            onClick: () => setManaging(true),
          },
        ],
      }}
      onClose={onClose}
    >
      <AccountStep
        {...step}
        columns={columns}
        recommendedCount={frequentCount}
      />
      {managing && (
        <EmbeddedPageOverlay
          href={routePaths.accounts}
          title={translate("transactionStepFlow.pickerDrawer.manageAccounts")}
          loadingLabel={translate(
            "transactionStepFlow.pickerDrawer.managementLoading",
          )}
          onClose={() => setManaging(false)}
        />
      )}
    </TransactionBottomEditorDrawer>
  );
}
