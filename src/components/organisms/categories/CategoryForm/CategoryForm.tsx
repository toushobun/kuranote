"use client";

import Dialog from "@mui/material/Dialog";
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
import { appZIndex } from "theme/zIndex";
import { categoryCreateMessages } from "config/categoryMessages";
import { defaultCategoryEmoji } from "config/categoryEmojis";
import { actionPendingMessages } from "config/actionPendingMessages";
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
        {categoryCreateMessages.title}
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
  const [iconName, setIconName] = useState(defaultCategoryEmoji);
  const filteredParentOptions = parentOptions.filter(
    (option) => option.type === selectedType,
  );

  function closeDialog() {
    onClose();
    setCategoryName("");
    setSelectedType(initialParent?.type ?? "expense");
    setSelectedParentId(initialParent?.id ?? "");
    setIconName(defaultCategoryEmoji);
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
      iconName !== defaultCategoryEmoji,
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
      <Dialog
        fullWidth
        maxWidth="sm"
        onClose={guard.requestClose}
        open={open}
        sx={initialParent ? { zIndex: appZIndex.dropdown } : undefined}
      >
        <DialogTitle>{categoryCreateMessages.title}</DialogTitle>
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
                label="分类名称"
                name="name"
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder="例如：餐饮、工资、交通"
                required
                slotProps={{ htmlInput: { maxLength: 100 } }}
                value={categoryName}
              />

              <TextField
                fullWidth
                label="分类类型"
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
                helperText="留空时创建大分类；选择大分类时创建可用于记账的小分类。"
                label="上级分类"
                name={initialParent ? undefined : "parentId"}
                disabled={!!initialParent}
                onChange={(event) => setSelectedParentId(event.target.value)}
                select
                slotProps={{ select: parentMenu }}
                value={selectedParentId}
              >
                <MenuItem value="">无上级分类</MenuItem>
                {filteredParentOptions.map((option) => (
                  <MenuItem key={option.id} value={option.id}>
                    {option.name}
                  </MenuItem>
                ))}
              </TextField>

              {initialParent && (
                <>
                  <input type="hidden" name="type" value={selectedType} />
                  <input
                    type="hidden"
                    name="parentId"
                    value={selectedParentId}
                  />
                </>
              )}
              <CategoryIconField onChange={setIconName} value={iconName} />
            </Stack>
          </DialogContent>
          <CategoryDialogActions
            onCancel={guard.requestClose}
            pendingLabel={actionPendingMessages.create}
            pending={pending}
            submitLabel={categoryCreateMessages.title}
          />
        </Stack>
      </Dialog>
      <UnsavedChangesDialog {...guard.dialogProps} />
    </>
  );
}
