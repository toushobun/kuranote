"use client";
import { useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";
import { routePaths } from "config/paths";
import {
  flowMessages,
  pickerDrawerMessages,
} from "config/transactionStepFlowMessages";
import { usePickerColumns } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import { EmbeddedPageOverlay } from "molecules/ui/EmbeddedPageOverlay/EmbeddedPageOverlay";
import { TransactionBottomEditorDrawer } from "molecules/transactions/TransactionBottomEditorDrawer/TransactionBottomEditorDrawer";
import {
  AccountStep,
  useAddAccountAndSelect,
} from "organisms/transactions/AccountStep/AccountStep";
import type { AccountStepProps } from "organisms/transactions/AccountStep/AccountStep.types";

/**
 * 小票（收支、账户周转）的选账户抽屉：头部设置可新增账户（新增后直接选中）、
 * 打开账户管理（叠在记账页上，草稿不丢）与切换每行个数，和选商家抽屉一致。
 */
export function ReceiptAccountDrawer({
  open,
  suspended,
  title,
  onClose,
  ...step
}: Omit<AccountStepProps, "columns"> & {
  open: boolean;
  suspended?: boolean;
  title: string;
  onClose: () => void;
}) {
  const [managing, setManaging] = useState(false);
  const { columns, pending, changeColumns } = usePickerColumns("account");
  const addAccount = useAddAccountAndSelect(step);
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
        actions: [
          ...(addAccount
            ? [
                {
                  label: flowMessages.addAccount,
                  icon: <AddIcon />,
                  onClick: addAccount,
                },
              ]
            : []),
          {
            label: pickerDrawerMessages.manageAccounts,
            icon: <ListAltOutlinedIcon />,
            onClick: () => setManaging(true),
          },
        ],
      }}
      onClose={onClose}
    >
      <AccountStep {...step} columns={columns} />
      {managing && (
        <EmbeddedPageOverlay
          href={routePaths.accounts}
          title={pickerDrawerMessages.manageAccounts}
          loadingLabel={pickerDrawerMessages.managementLoading}
          onClose={() => setManaging(false)}
        />
      )}
    </TransactionBottomEditorDrawer>
  );
}
