"use client";

import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";

import { CreateButton } from "atoms/ui/CreateButton";
import {
  BackLayerScope,
  transactionBackLayerLevels,
  useSelectBackLayer,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import { defaultCategoryIcon } from "config/categoryIcons";
import { translate } from "i18n/translate";
import { settingsPageActionButtonSx } from "templates/layout/SettingsPageLayout";
import {
  type CategoryAction,
  type CategoryActionState,
  type CategoryParentOption,
  categoryTypeOptions,
} from "types/categories";
import type { TransactionType } from "types/transactions";

import { CategoryDialogActions } from "../CategoryDialogActions/CategoryDialogActions";
import { CategoryIconField } from "../CategoryIconField/CategoryIconField";

type CategoryFormProps = {
  createCategoryAction: CategoryAction;
  createState?: CategoryActionState;
  onCreateFeedback?: (state: CategoryActionState) => void;
  parentOptions: CategoryParentOption[];
};

function isTransactionType(value: string): value is TransactionType {
  return value === "expense" || value === "income";
}

type CategoryCreateDialogProps = CategoryFormProps & {
  open: boolean;
  onClose: () => void;
  initialParent?: CategoryParentOption;
  layer?: number;
  pending?: boolean;
  onCreated?: (
    category: NonNullable<CategoryActionState["createdCategory"]>,
  ) => void;
};

export function CategoryForm(props: CategoryFormProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <CreateButton
        onClick={() => setOpen(true)}
        size="small"
        sx={settingsPageActionButtonSx}
        type="button"
      >
        {translate("category.create.title")}
      </CreateButton>
      <CategoryCreateDialog
        {...props}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

export function CategoryCreateDialog(props: CategoryCreateDialogProps) {
  return (
    <BackLayerScope
      level={props.layer ?? transactionBackLayerLevels.pageOverlay}
    >
      <CategoryFormContent {...props} />
    </BackLayerScope>
  );
}

function CategoryFormContent({
  createCategoryAction,
  createState,
  onCreateFeedback,
  parentOptions,
  open,
  onClose,
  initialParent,
  layer = transactionBackLayerLevels.pageOverlay,
  pending,
  onCreated,
}: CategoryCreateDialogProps) {
  const formId = useId();
  const [categoryName, setCategoryName] = useState("");
  const [selectedType, setSelectedType] = useState<TransactionType>(
    initialParent?.type ?? "expense",
  );
  const [selectedParentId, setSelectedParentId] = useState(
    initialParent?.id ?? "",
  );
  const [iconName, setIconName] = useState<string>(defaultCategoryIcon);
  const filteredParentOptions = parentOptions.filter(
    (option) => option.type === selectedType,
  );

  function closeDialog() {
    onClose();
    setCategoryName("");
    setSelectedType(initialParent?.type ?? "expense");
    setSelectedParentId(initialParent?.id ?? "");
    setIconName(defaultCategoryIcon);
  }

  const typeMenu = useSelectBackLayer(1);
  const parentMenu = useSelectBackLayer(1);
  const guard = useUnsavedChangesGuard({
    active: open,
    disabled: pending,
    isDirty:
      categoryName !== "" ||
      selectedType !== (initialParent?.type ?? "expense") ||
      selectedParentId !== (initialParent?.id ?? "") ||
      iconName !== defaultCategoryIcon,
    layer,
    onClose: closeDialog,
    saveFormId: formId,
  });
  const previousCreateState = useRef(createState);
  const finishSave = useEffectEvent((state: CategoryActionState) => {
    const success = Boolean(state.success && !state.error);
    void guard.completeSave(success, formId).then((handled) => {
      if (success) {
        if (state.createdCategory) onCreated?.(state.createdCategory);
        closeDialog();
      }
      onCreateFeedback?.(handled ? {} : state);
    });
  });
  useEffect(() => {
    if (previousCreateState.current === createState) return;
    previousCreateState.current = createState;
    if (createState) finishSave(createState);
  }, [createState]);

  return (
    <>
      <KeyboardAwareDialog
        fullWidth
        maxWidth="sm"
        onClose={guard.requestClose}
        open={open}
      >
        <DialogTitle>{translate("category.create.title")}</DialogTitle>
        <Stack
          component="form"
          action={(data) =>
            guard.runInPlaceAction(async () => createCategoryAction(data))
          }
          id={formId}
        >
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <TextField
                autoComplete="off"
                fullWidth
                label={translate("categoryUi.CategoryForm.nameLabel")}
                name="name"
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder={translate(
                  "categoryUi.CategoryForm.namePlaceholder",
                )}
                required
                slotProps={{ htmlInput: { maxLength: 100 } }}
                value={categoryName}
              />

              <TextField
                fullWidth
                label={translate("categoryUi.CategoryForm.typeLabel")}
                name={initialParent ? undefined : "type"}
                disabled={!!initialParent}
                onChange={(event) => {
                  const value = event.target.value;

                  if (isTransactionType(value)) {
                    setSelectedType(value);
                    setSelectedParentId("");
                  }
                }}
                required
                select
                slotProps={{ select: typeMenu }}
                value={selectedType}
              >
                {categoryTypeOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                fullWidth
                helperText={
                  initialParent
                    ? undefined
                    : translate("categoryUi.CategoryForm.parentHelper")
                }
                label={translate("categoryUi.CategoryForm.parentLabel")}
                name="parentId"
                required={!!initialParent}
                onChange={(event) => setSelectedParentId(event.target.value)}
                select
                slotProps={{ select: parentMenu }}
                value={selectedParentId}
              >
                {!initialParent && (
                  <MenuItem value="">
                    {translate("categoryUi.CategoryForm.noParent")}
                  </MenuItem>
                )}
                {filteredParentOptions.map((option) => (
                  <MenuItem key={option.id} value={option.id}>
                    {option.name}
                  </MenuItem>
                ))}
              </TextField>

              {initialParent && (
                <input type="hidden" name="type" value={selectedType} />
              )}
              <CategoryIconField onChange={setIconName} value={iconName} />
            </Stack>
          </DialogContent>
          <CategoryDialogActions
            onCancel={guard.requestClose}
            pendingLabel={translate("actionPending.create")}
            pending={pending}
            submitLabel={translate("category.create.title")}
          />
        </Stack>
      </KeyboardAwareDialog>
      <UnsavedChangesDialog {...guard.dialogProps} />
    </>
  );
}
