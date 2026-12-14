"use client";
import {
  createContext,
  useContext,
  useActionState,
  useId,
  useState,
  type ReactNode,
} from "react";
import {
  BackLayerScope,
  transactionBackLayerLevels,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { appZIndex } from "theme/zIndex";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import IconButton from "@mui/material/IconButton";
import { useLockDocumentScroll } from "molecules/ui/DocumentScrollLock/useLockDocumentScroll";
import { fullScreenHeaderPaddingTop } from "molecules/ui/WizardDialog/wizardDialogStyles";
import { BottomSlideTransition } from "molecules/ui/BottomSlideTransition";
import { CategoryCreateDialog } from "organisms/categories/CategoryForm/CategoryForm";
import type {
  CategoryParentOption,
  CategoryStateAction,
} from "types/categories";
import { categoryCreateMessages } from "config/categoryMessages";
import {
  ActionFailureFeedback,
  SuccessFeedbackDialog,
} from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import {
  MerchantCreateBody,
  type MerchantCreateTemplateProps,
} from "templates/merchants/MerchantCreate";
import {
  AccountCreateBody,
  type AccountCreateTemplateProps,
} from "templates/accounts/AccountCreate";
import { flowMessages as m } from "config/transactionStepFlowMessages";
import { useReceiptCreationState } from "./useReceiptCreationState";

export type ReceiptCreationData = {
  merchant: MerchantCreateTemplateProps;
  account: AccountCreateTemplateProps;
  category?: {
    parentOptions: CategoryParentOption[];
    createCategoryAction: CategoryStateAction;
  };
} | null;
const ReceiptCreationContext = createContext<ReturnType<
  typeof useReceiptCreationState
> | null>(null);
export function useReceiptCreation() {
  return useContext(ReceiptCreationContext);
}

/** 弹层独立于小票表单，关闭时只卸载新增主体。 */
export function ReceiptCreationProvider({
  children,
  data,
}: {
  children: ReactNode;
  data: ReceiptCreationData;
}) {
  const w = useReceiptCreationState(data);
  return (
    <ReceiptCreationContext.Provider value={w}>
      {children}
      {w.editor?.type === "category" && data?.category ? (
        <ReceiptCategoryEditor
          w={w}
          data={data.category}
          parent={w.editor.parent}
        />
      ) : w.editor ? (
        <ReceiptCreationEditor w={w} data={data} />
      ) : null}
      <SuccessFeedbackDialog
        aboveModal
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        open={!!w.message}
        onClose={w.clearMessage}
        title={w.message}
      />
    </ReceiptCreationContext.Provider>
  );
}

function ReceiptCreationEditor({
  w,
  data,
}: {
  w: ReturnType<typeof useReceiptCreationState>;
  data: ReceiptCreationData;
}) {
  useLockDocumentScroll(!!w.editor);
  const [dirty, setDirty] = useState(false);
  const formId = useId();
  const level = transactionBackLayerLevels.creation;
  const guard = useUnsavedChangesGuard({
    isDirty: dirty,
    saveFormId: formId,
    onClose: w.close,
    layer: level,
    disabled: w.pending,
  });
  const close = guard.requestClose;
  return (
    <>
      <BackLayerScope level={level + 1}>
        <Dialog
          open={!!w.editor}
          aria-labelledby="receipt-creation-title"
          fullScreen
          sx={{ zIndex: appZIndex.dropdown }}
          onClose={close}
          slots={{ transition: BottomSlideTransition }}
        >
          <DialogTitle
            id="receipt-creation-title"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              pt: fullScreenHeaderPaddingTop,
            }}
          >
            <IconButton
              aria-label={m.creationClose}
              disabled={w.pending}
              onClick={close}
            >
              <CloseRoundedIcon />
            </IconButton>
            {w.editor?.type === "merchant" ? m.addMerchant : m.addAccount}
          </DialogTitle>
          <DialogContent sx={{ bgcolor: "background.default", p: 2.5 }}>
            {data && w.editor?.type === "merchant" && (
              <MerchantCreateBody
                {...data.merchant}
                formId={formId}
                onDirtyChange={setDirty}
                createMerchantAction={w.trackAction((state, dataValue) =>
                  guard.runAction(() =>
                    data.merchant.createMerchantAction(state, dataValue),
                  ),
                )}
                initialName={w.editor.name}
                initialTagIds={w.editor.initialTagIds}
                onCancel={close}
                onCreated={w.merchantCreated}
              />
            )}
            {data && w.editor?.type === "account" && (
              <AccountCreateBody
                {...data.account}
                formId={formId}
                onDirtyChange={setDirty}
                createAccountAction={w.trackAction((state, dataValue) =>
                  guard.runAction(() =>
                    data.account.createAccountAction(state, dataValue),
                  ),
                )}
                onCancel={close}
                onCreated={w.accountCreated}
              />
            )}
          </DialogContent>
        </Dialog>
      </BackLayerScope>
      <UnsavedChangesDialog {...guard.dialogProps} />
    </>
  );
}

function ReceiptCategoryEditor({
  w,
  data,
  parent,
}: {
  w: ReturnType<typeof useReceiptCreationState>;
  data: NonNullable<NonNullable<ReceiptCreationData>["category"]>;
  parent: CategoryParentOption;
}) {
  const create = w.trackAction(data.createCategoryAction);
  const [state, action, pending] = useActionState(create, {});
  return (
    <>
      <CategoryCreateDialog
        open
        onClose={w.close}
        parentOptions={data.parentOptions}
        initialParent={parent}
        layer={transactionBackLayerLevels.creation}
        createCategoryAction={action}
        createState={state}
        pending={pending || w.pending}
        onCreated={w.categoryCreated}
      />
      <ActionFailureFeedback
        state={state}
        title={categoryCreateMessages.failure}
      />
    </>
  );
}
