"use client";

import ArchiveRoundedIcon from "@mui/icons-material/ArchiveRounded";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useActionState, useState } from "react";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import { defaultMerchantTagIcon } from "config/merchantTagIcons";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { MerchantFailureFeedback } from "organisms/merchants/MerchantFailureFeedback/MerchantFailureFeedback";
import { MerchantTagIconField } from "organisms/merchants/MerchantTagIconField/MerchantTagIconField";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import type {
  MerchantTag,
  MerchantTagActionState,
  MerchantTagStateAction,
} from "types/merchants";

export type MerchantTagEditorTarget =
  | { kind: "create" }
  | { kind: "edit"; tag: MerchantTag };

type MerchantTagEditorProps = {
  archiveAction: MerchantTagStateAction;
  createAction: MerchantTagStateAction;
  onClose: () => void;
  /** null 时弹窗关闭。 */
  target: MerchantTagEditorTarget | null;
  updateAction: MerchantTagStateAction;
};

const initialState: MerchantTagActionState = {};
const createFormId = "merchant-tag-create-form";
const editFormId = "merchant-tag-edit-form";

/** 新增 / 编辑（含归档）商家分类的弹窗。 */
export function MerchantTagEditor({
  archiveAction,
  createAction,
  onClose,
  target,
  updateAction,
}: MerchantTagEditorProps) {
  // 弹窗关闭动画期间保留上一次的内容，避免标题、按钮在淡出时跳变。
  const [shown, setShown] = useState(target);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<string>(defaultMerchantTagIcon);
  const [successTitle, setSuccessTitle] = useState<string | null>(null);
  if (target && target !== shown) {
    setShown(target);
    setName(target.kind === "edit" ? target.tag.name : "");
    setIcon(target.kind === "edit" ? target.tag.icon : defaultMerchantTagIcon);
  }

  function closeOnSuccess(
    action: MerchantTagStateAction,
  ): MerchantTagStateAction {
    return async (previousState, formData) => {
      const nextState = await action(previousState, formData);
      if (!nextState.error) {
        onClose();
        setSuccessTitle(nextState.success ?? null);
      }
      return nextState;
    };
  }

  const [createState, dispatchCreate, createPending] = useActionState(
    closeOnSuccess(createAction),
    initialState,
  );
  const [updateState, dispatchUpdate, updatePending] = useActionState(
    closeOnSuccess(updateAction),
    initialState,
  );
  const [archiveState, dispatchArchive, archivePending] = useActionState(
    closeOnSuccess(archiveAction),
    initialState,
  );
  const editingTagId = shown?.kind === "edit" ? shown.tag.id : "";
  const isCreate = shown?.kind === "create";

  return (
    <>
      <KeyboardAwareDialog
        fullWidth
        maxWidth="sm"
        onClose={onClose}
        open={target !== null}
      >
        <DialogTitle>
          {isCreate
            ? translate("merchant.addCategory")
            : translate("merchant.editCategoryTitle")}
        </DialogTitle>
        <DialogContent dividers>
          <Stack
            action={isCreate ? dispatchCreate : dispatchUpdate}
            component="form"
            id={isCreate ? createFormId : editFormId}
            spacing={2.5}
            useFlexGap
          >
            {isCreate ? null : (
              <input name="tagId" type="hidden" value={editingTagId} />
            )}
            <TextField
              autoComplete="off"
              fullWidth
              label={translate("merchant.categoryNameLabel")}
              name="name"
              onChange={(event) => setName(event.target.value)}
              required
              slotProps={{ htmlInput: { maxLength: 100 } }}
              value={name}
            />
            <MerchantTagIconField onChange={setIcon} value={icon} />
          </Stack>
        </DialogContent>
        {isCreate ? (
          <DialogActions>
            <Button onClick={onClose}>{translate("merchant.cancel")}</Button>
            <ActionButton
              form={createFormId}
              pending={createPending}
              pendingLabel={translate("actionPending.create")}
              type="submit"
              variant="contained"
            >
              {translate("merchant.createCategorySubmit")}
            </ActionButton>
          </DialogActions>
        ) : (
          <DialogActions sx={{ justifyContent: "space-between" }}>
            <Stack action={dispatchArchive} component="form">
              <input name="tagId" type="hidden" value={editingTagId} />
              <ActionButton
                color="error"
                pending={archivePending}
                pendingLabel={translate("actionPending.remove")}
                startIcon={<ArchiveRoundedIcon />}
                type="submit"
              >
                {translate("merchant.archiveCategory")}
              </ActionButton>
            </Stack>
            <Stack direction="row" spacing={1}>
              <Button onClick={onClose}>{translate("merchant.cancel")}</Button>
              <ActionButton
                form={editFormId}
                pending={updatePending}
                pendingLabel={translate("actionPending.save")}
                type="submit"
                variant="contained"
              >
                {translate("merchant.saveCategorySubmit")}
              </ActionButton>
            </Stack>
          </DialogActions>
        )}
      </KeyboardAwareDialog>
      <MerchantFailureFeedback
        state={createState}
        title={translate("merchant.categoryCreateErrorTitle")}
      />
      <MerchantFailureFeedback
        state={updateState}
        title={translate("merchant.categoryUpdateErrorTitle")}
      />
      <MerchantFailureFeedback
        state={archiveState}
        title={translate("merchant.categoryArchiveErrorTitle")}
      />
      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        onClose={() => setSuccessTitle(null)}
        open={successTitle !== null}
        title={successTitle ?? ""}
      />
    </>
  );
}
