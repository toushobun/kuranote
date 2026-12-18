"use client";

import ArchiveRoundedIcon from "@mui/icons-material/ArchiveRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { actionPendingMessages } from "config/actionPendingMessages";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useActionState, useEffect, useRef, useState } from "react";

import { IconBadge } from "atoms/ui/IconBadge";
import { defaultMerchantTagIcon } from "config/merchantTagIcons";
import { merchantText } from "config/merchantText";
import { routePaths } from "config/paths";
import { SortableList } from "molecules/ui/SortableList/SortableList";
import { SortableItem } from "molecules/ui/SortableList/SortableItem";
import { SelectableFilterTag } from "molecules/ui/SelectableFilterTag/SelectableFilterTag";
import { MerchantFailureFeedback } from "organisms/merchants/MerchantFailureFeedback/MerchantFailureFeedback";
import { MerchantTagIconField } from "organisms/merchants/MerchantTagIconField/MerchantTagIconField";
import { SortableDragHandle } from "molecules/ui/SortableList/SortableDragHandle/SortableDragHandle";
import { designTokens } from "theme/theme";
import type {
  MerchantTag,
  MerchantTagActionState,
  MerchantTagReorderAction,
  MerchantTagStateAction,
} from "types/merchants";

import { useMerchantTagManager } from "./useMerchantTagManager";
import { KuraItemIcon } from "atoms/icons";

type MerchantTagFilterProps = {
  keyword: string;
  mode?: "filter";
  selectedTagId?: string | null;
  tags: MerchantTag[];
};

type MerchantTagManagementProps = {
  active: boolean;
  archiveAction: MerchantTagStateAction;
  createAction: MerchantTagStateAction;
  mode: "management";
  onPendingChange?: (pending: boolean) => void;
  reorderAction: MerchantTagReorderAction;
  tags: MerchantTag[];
  updateAction: MerchantTagStateAction;
};

type MerchantTagManagerProps =
  | MerchantTagFilterProps
  | MerchantTagManagementProps;

const initialState: MerchantTagActionState = {};

function filterHref(keyword: string, tagId?: string) {
  const query = new URLSearchParams();
  if (keyword.trim()) query.set("q", keyword.trim());
  if (tagId) query.set("tagId", tagId);
  const suffix = query.toString();
  return suffix ? `${routePaths.merchants}?${suffix}` : routePaths.merchants;
}

function MerchantTagFilter({
  keyword,
  selectedTagId,
  tags,
}: MerchantTagFilterProps) {
  const [scrollbarVisible, setScrollbarVisible] = useState(false);
  const scrollInteractionRef = useRef(false);
  const scrollbarTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (scrollbarTimerRef.current) clearTimeout(scrollbarTimerRef.current);
    },
    [],
  );

  function showScrollbar() {
    setScrollbarVisible(true);
    if (scrollbarTimerRef.current) clearTimeout(scrollbarTimerRef.current);
    scrollbarTimerRef.current = setTimeout(() => {
      scrollInteractionRef.current = false;
      setScrollbarVisible(false);
    }, 300);
  }

  function startScrollInteraction() {
    scrollInteractionRef.current = true;
    showScrollbar();
  }

  return (
    <Stack
      aria-label={merchantText.categoryFilterAriaLabel}
      data-testid="merchant-tag-filter-list"
      direction="row"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          startScrollInteraction();
        }
      }}
      onScroll={() => {
        if (scrollInteractionRef.current) showScrollbar();
      }}
      onTouchMove={startScrollInteraction}
      onWheel={startScrollInteraction}
      sx={{
        WebkitOverflowScrolling: "touch",
        "&::-webkit-scrollbar": { height: scrollbarVisible ? 4 : 0 },
        "&::-webkit-scrollbar-thumb": {
          bgcolor: "divider",
          borderRadius: `${designTokens.radius.full}px`,
        },
        flexWrap: "nowrap",
        gap: 1,
        overflowX: "auto",
        overscrollBehaviorX: "contain",
        pb: 0.5,
        px: 1,
        scrollbarWidth: scrollbarVisible ? "thin" : "none",
      }}
    >
      {tags.map((tag) => {
        const selected = selectedTagId === tag.id;

        return (
          <SelectableFilterTag
            ariaLabel={merchantText.categoryFilterItemAriaLabel(
              tag.name,
              tag.merchant_count,
            )}
            count={tag.merchant_count}
            href={filterHref(keyword, tag.id)}
            icon={<KuraItemIcon fallback="tag-default" name={tag.icon} />}
            key={tag.id}
            label={tag.name}
            selected={selected}
          />
        );
      })}
    </Stack>
  );
}

function MerchantTagManagement({
  active,
  archiveAction,
  createAction,
  onPendingChange,
  reorderAction,
  tags,
  updateAction,
}: MerchantTagManagementProps) {
  const [editingTag, setEditingTag] = useState<MerchantTag | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<string>(defaultMerchantTagIcon);
  const [createState, dispatchCreate, createPending] = useActionState(
    async (previousState: MerchantTagActionState, formData: FormData) => {
      const nextState = await createAction(previousState, formData);
      if (!nextState.error) setCreating(false);
      return nextState;
    },
    initialState,
  );
  const [updateState, dispatchUpdate, updatePending] = useActionState(
    async (previousState: MerchantTagActionState, formData: FormData) => {
      const nextState = await updateAction(previousState, formData);
      if (!nextState.error) setEditingTag(null);
      return nextState;
    },
    initialState,
  );
  const [archiveState, dispatchArchive, archivePending] = useActionState(
    async (previousState: MerchantTagActionState, formData: FormData) => {
      const nextState = await archiveAction(previousState, formData);
      if (!nextState.error) setEditingTag(null);
      return nextState;
    },
    initialState,
  );
  const [reorderState, setReorderState] = useState(initialState);
  const manager = useMerchantTagManager({
    onReorderError: setReorderState,
    reorderAction,
    tags,
  });
  const pending =
    createPending || updatePending || archivePending || manager.isPending;

  useEffect(() => {
    onPendingChange?.(pending);
  }, [onPendingChange, pending]);

  useEffect(
    () => () => {
      onPendingChange?.(false);
    },
    [onPendingChange],
  );

  function openCreate() {
    setName("");
    setIcon(defaultMerchantTagIcon);
    setCreating(true);
  }

  function openEdit(tag: MerchantTag) {
    setName(tag.name);
    setIcon(tag.icon);
    setEditingTag(tag);
  }

  return (
    <Stack spacing={1.5}>
      <SortableList
        disabled={pending || !active}
        items={manager.orderedTags.map((tag) => tag.id)}
        onReorder={manager.submitOrder}
      >
        <Stack data-testid="merchant-tag-management-list" sx={{ gap: 1 }}>
          {manager.orderedTags.map((tag) => (
            <SortableItem key={tag.id} id={tag.id}>
              {(handleProps) => (
                <Stack
                  data-merchant-tag-row-id={tag.id}
                  direction="row"
                  spacing={1}
                  sx={{
                    alignItems: "center",
                    border: 1,
                    borderColor: "divider",
                    borderRadius: `${designTokens.radius.item}px`,
                    minHeight: 64,
                    px: 1.5,
                    py: 0.5,
                  }}
                >
                  <Box
                    aria-hidden
                    sx={{
                      alignItems: "center",
                      bgcolor: "var(--user-theme-icon-badge-bg)",
                      borderRadius: `${designTokens.radius.sm}px`,
                      display: "flex",
                      fontSize: "1.5rem",
                      height: 42,
                      justifyContent: "center",
                      width: 42,
                    }}
                  >
                    <KuraItemIcon fallback="tag-default" name={tag.icon} />
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center" }}
                    >
                      <Typography noWrap sx={{ fontWeight: 700 }}>
                        {tag.name}
                      </Typography>
                      <IconBadge
                        label={`${tag.merchant_count} 个商家`}
                        size="sm"
                        sx={{
                          height: (theme) => theme.spacing(3),
                          minWidth: (theme) => theme.spacing(3),
                          px: 0.75,
                          typography: "caption",
                          width: "auto",
                        }}
                      >
                        {tag.merchant_count}
                      </IconBadge>
                    </Stack>
                  </Box>
                  <Button
                    aria-label={`编辑${tag.name}`}
                    disabled={pending || !active}
                    onClick={() => openEdit(tag)}
                    size="small"
                    startIcon={<EditRoundedIcon fontSize="small" />}
                    sx={{ color: "text.secondary", flexShrink: 0, minWidth: 0 }}
                  >
                    {merchantText.editCategory}
                  </Button>
                  <Divider flexItem orientation="vertical" />
                  <SortableDragHandle
                    name={tag.name}
                    handleProps={handleProps}
                  />
                </Stack>
              )}
            </SortableItem>
          ))}
        </Stack>
      </SortableList>
      <Button
        disabled={pending || !active}
        onClick={openCreate}
        startIcon={<AddRoundedIcon />}
        sx={{
          borderRadius: `${designTokens.radius.item}px`,
          borderStyle: "dashed",
          py: 1.25,
        }}
        type="button"
        variant="outlined"
      >
        {merchantText.addCategory}
      </Button>

      <KeyboardAwareDialog
        fullWidth
        maxWidth="sm"
        onClose={() => setCreating(false)}
        open={active && creating}
        slotProps={{ transition: { onExited: () => setCreating(false) } }}
      >
        <DialogTitle>{merchantText.addCategory}</DialogTitle>
        <DialogContent dividers>
          <Stack
            action={dispatchCreate}
            component="form"
            id="merchant-tag-create-form"
            spacing={2.5}
          >
            <TextField
              autoComplete="off"
              fullWidth
              label={merchantText.categoryNameLabel}
              name="name"
              onChange={(event) => setName(event.target.value)}
              required
              slotProps={{ htmlInput: { maxLength: 100 } }}
              value={name}
            />
            <MerchantTagIconField onChange={setIcon} value={icon} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreating(false)}>取消</Button>
          <ActionButton
            pending={createPending}
            pendingLabel={actionPendingMessages.create}
            form="merchant-tag-create-form"
            type="submit"
            variant="contained"
          >
            新增
          </ActionButton>
        </DialogActions>
      </KeyboardAwareDialog>

      <KeyboardAwareDialog
        fullWidth
        maxWidth="sm"
        onClose={() => setEditingTag(null)}
        open={active && editingTag !== null}
        slotProps={{ transition: { onExited: () => setEditingTag(null) } }}
      >
        <DialogTitle>{merchantText.editCategoryTitle}</DialogTitle>
        <DialogContent dividers>
          <Stack
            action={dispatchUpdate}
            component="form"
            id="merchant-tag-edit-form"
            spacing={2.5}
            useFlexGap
          >
            <input name="tagId" type="hidden" value={editingTag?.id ?? ""} />
            <TextField
              autoComplete="off"
              fullWidth
              label={merchantText.categoryNameLabel}
              name="name"
              onChange={(event) => setName(event.target.value)}
              required
              slotProps={{ htmlInput: { maxLength: 100 } }}
              value={name}
            />
            <MerchantTagIconField onChange={setIcon} value={icon} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "space-between" }}>
          <Stack action={dispatchArchive} component="form">
            <input name="tagId" type="hidden" value={editingTag?.id ?? ""} />
            <ActionButton
              color="error"
              pending={archivePending}
              pendingLabel={actionPendingMessages.archive}
              startIcon={<ArchiveRoundedIcon />}
              type="submit"
            >
              {merchantText.archiveCategory}
            </ActionButton>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button onClick={() => setEditingTag(null)}>取消</Button>
            <ActionButton
              pending={updatePending}
              pendingLabel={actionPendingMessages.save}
              form="merchant-tag-edit-form"
              type="submit"
              variant="contained"
            >
              保存
            </ActionButton>
          </Stack>
        </DialogActions>
      </KeyboardAwareDialog>

      <MerchantFailureFeedback
        state={createState}
        title={merchantText.categoryCreateErrorTitle}
      />
      <MerchantFailureFeedback
        state={updateState}
        title={merchantText.categoryUpdateErrorTitle}
      />
      <MerchantFailureFeedback
        state={archiveState}
        title={merchantText.categoryArchiveErrorTitle}
      />
      <MerchantFailureFeedback
        state={reorderState}
        title={merchantText.categoryReorderErrorTitle}
      />
    </Stack>
  );
}

export function MerchantTagManager(props: MerchantTagManagerProps) {
  if (props.mode === "management") {
    return <MerchantTagManagement {...props} />;
  }

  return <MerchantTagFilter {...props} />;
}
