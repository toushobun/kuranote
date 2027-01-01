"use client";
import { useCallback, useEffect, useState } from "react";
import {
  BackLayerScope,
  transactionBackLayerLevels,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { WizardDialogSwitch } from "molecules/ui/WizardDialog/WizardDialogSwitch";
import { navigationRevealLayerAttribute } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { MerchantPresetLauncher } from "organisms/merchants/MerchantPresetLauncher/MerchantPresetLauncher";
import type { FlowMerchant } from "organisms/transactions/MerchantStep/MerchantStep.types";
import { TransactionStepFlow } from "organisms/transactions/TransactionStepFlow/TransactionStepFlow";
import { TransferReceiptFlow } from "organisms/transactions/TransferReceiptFlow/TransferReceiptFlow";
import type { TransactionStepFlowProps } from "organisms/transactions/TransactionStepFlow/TransactionStepFlow.types";
import { transactionEntryMethods } from "@/constants/transactionEntryMethods";
import type {
  MerchantPresetLoadAction,
  MerchantPresetStateAction,
  MerchantTag,
} from "types/merchants";
import type {
  TransactionAccountOption,
  TransactionCategoryOption,
  TransactionEntryMethod,
} from "types/transactions";
import type { TransactionRetryDraft } from "utils/transactionSaveQueue/retryDraft";
import {
  clearPendingReceiptPhoto,
  peekPendingReceiptPhoto,
} from "utils/pendingReceiptPhoto";
import type { ReceiptPhotoRequest } from "organisms/transactions/TransactionStepFlow/useReceiptPhotoEntry";

import { useNewTransactionStepFlow } from "./useNewTransactionStepFlow";

import type { TransactionOffsetEntry } from "internal/transaction";

type NewTransactionStepFlowProps = Pick<
  TransactionStepFlowProps,
  "action" | "frequentMerchants"
> & {
  accountOptions: TransactionAccountOption[];
  addPresetsAction: MerchantPresetStateAction;
  categoryOptions: TransactionCategoryOption[];
  /** 打开记一笔时的方式（由 URL 决定）；之后在浏览器端切换。 */
  initialMethod?: TransactionEntryMethod;
  ledgerId: string;
  offsetEntry?: TransactionOffsetEntry | null;
  /** 不传时关闭回到明细页。 */
  onClose?: () => void;
  /** 被拒绝的新增改完重新保存、定期记账带入的内容（#1270、#1350）。 */
  retryDraft?: TransactionRetryDraft | null;
  loadPresetsAction: MerchantPresetLoadAction;
  merchantOptions: FlowMerchant[];
  merchantTags: MerchantTag[];
  multiAccountPaymentEnabled: boolean;
  transactionItemSpecialStatusEnabled: boolean;
  /** 叠在其他页面上打开时不把记账方式写进地址。 */
  syncMethodUrl?: boolean;
};

/**
 * 记一笔（#943）：「从商家记账」接入页面数据（含常用商家），选商家后的建议在浏览器端异步读取；
 * 「账户周转」是同一外框的转账小票，两种方式在浏览器端切换（#1050），
 * 标题栏不动、内容按「切换记账方式」抽屉里的顺序左右滑动（#1055）。
 */
export function NewTransactionStepFlow(props: NewTransactionStepFlowProps) {
  const w = useNewTransactionStepFlow({
    initialMethod: props.initialMethod ?? "merchant",
    ledgerId: props.ledgerId,
    onClose: props.onClose,
    syncMethodUrl: props.syncMethodUrl,
  });
  const [merchantTouched, setMerchantTouched] = useState(false);
  // 拍照记账（#1420）：首页选好的照片在打开时取走；切换方式里再选照片时换新的。
  const [photoRequest, setPhotoRequest] = useState<ReceiptPhotoRequest | null>(
    () => {
      const file = peekPendingReceiptPhoto();
      return file ? { id: 1, file } : null;
    },
  );
  useEffect(() => clearPendingReceiptPhoto(), []);
  function selectPhoto(file: File) {
    setPhotoRequest((current) => ({ id: (current?.id ?? 0) + 1, file }));
    if (w.method !== "merchant") w.onMethodChange("merchant");
  }
  const [transferTouched, setTransferTouched] = useState(false);
  const touchMerchant = useCallback(() => setMerchantTouched(true), []);
  const touchTransfer = useCallback(() => setTransferTouched(true), []);
  function renderMethod(method: string) {
    if (method === "transfer") {
      return (
        <TransferReceiptFlow
          draft={{ otherTouched: merchantTouched, onTouched: touchTransfer }}
          accounts={props.accountOptions}
          action={props.action}
          draftValues={
            props.retryDraft?.kind === "transfer"
              ? props.retryDraft.values
              : undefined
          }
          onClose={w.onClose}
          onMethodChange={w.onMethodChange}
          onPhotoSelect={selectPhoto}
        />
      );
    }
    return (
      <TransactionStepFlow
        ledgerId={props.ledgerId}
        draft={{ otherTouched: transferTouched, onTouched: touchMerchant }}
        open
        offsetEntry={props.offsetEntry}
        draftValues={
          props.retryDraft?.kind === "normal"
            ? props.retryDraft.values
            : undefined
        }
        merchantPickerSuspended={w.presetsOpen}
        action={props.action}
        accounts={props.accountOptions}
        merchants={props.merchantOptions}
        merchantTags={props.merchantTags}
        frequentMerchants={props.frequentMerchants}
        suggestions={w.suggestions}
        suggestionsMerchantId={w.suggestionsMerchantId}
        itemsOptions={{
          categoryOptions: props.categoryOptions,
          multiAccountPaymentEnabled: props.multiAccountPaymentEnabled,
          transactionItemSpecialStatusEnabled:
            props.transactionItemSpecialStatusEnabled,
        }}
        onClose={w.onClose}
        onMethodChange={w.onMethodChange}
        photoRequest={photoRequest}
        onPhotoSelect={selectPhoto}
        {...w.flowHandlers}
      />
    );
  }
  return (
    <>
      <WizardDialogSwitch
        keepMounted
        activeKey={w.method}
        order={entryMethodOrder}
        renderPane={renderMethod}
        rootAttributes={{ [navigationRevealLayerAttribute]: true }}
      />
      {w.presetsOpen ? (
        <BackLayerScope level={transactionBackLayerLevels.creation}>
          <MerchantPresetLauncher
            action={props.addPresetsAction}
            loadAction={props.loadPresetsAction}
            onClose={w.closePresets}
            onSaved={w.onPresetsAdded}
          />
        </BackLayerScope>
      ) : null}
    </>
  );
}

const entryMethodOrder = transactionEntryMethods.map((method) => method.id);
