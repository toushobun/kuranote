"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useId, useState, type FormEvent } from "react";

import { EditIconButton } from "atoms/ui/EditIconButton/EditIconButton";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { translate } from "i18n/translate";
import { merchantNameMaxLength } from "config/merchantLimits";
import type { SuishoujiNoteMerchantGroup } from "internal/dataImport";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import { designTokens } from "theme/theme";
import { appZIndex } from "theme/zIndex";

type SuishoujiNoteMerchantDrawerProps = {
  /** 已采用的分组：分组键 → 商家名。 */
  accepted: ReadonlyMap<string, string>;
  groups: readonly SuishoujiNoteMerchantGroup[];
  onClose: () => void;
  onConfirm: (accepted: Map<string, string>) => void;
  open: boolean;
  /** 每次打开时递增，用来重设抽屉草稿。 */
  sessionId: number;
};

type Draft = {
  checked: Set<string>;
  names: Map<string, string>;
};

function createDraft(
  groups: readonly SuishoujiNoteMerchantGroup[],
  accepted: ReadonlyMap<string, string>,
): Draft {
  return {
    checked: new Set(accepted.keys()),
    names: new Map(
      groups.map((group) => [
        group.key,
        accepted.get(group.key) ?? group.merchantName,
      ]),
    ),
  };
}

function GroupRow({
  checked,
  group,
  name,
  onEdit,
  onToggle,
}: {
  checked: boolean;
  group: SuishoujiNoteMerchantGroup;
  name: string;
  onEdit?: () => void;
  onToggle: () => void;
}) {
  return (
    <Stack
      component="li"
      direction="row"
      spacing={1.25}
      sx={{ alignItems: "center", py: 0.75 }}
    >
      <EntityAvatar kind="merchant" name={name} size={36} toneKey={name} />
      <Stack sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="body2"
          sx={{ fontWeight: 700, overflowWrap: "anywhere" }}
        >
          {name}
          <Typography
            component="span"
            variant="caption"
            color="textSecondary"
            sx={{ ml: 1 }}
          >
            {translate(
              "dataImportExport.suishoujiImport.noteMerchantDrawer.count",
              { count: String(group.rowCount) },
            )}
          </Typography>
        </Typography>
        <Typography
          variant="caption"
          color="textSecondary"
          sx={{ overflowWrap: "anywhere" }}
        >
          {translate(
            "dataImportExport.suishoujiImport.noteMerchantDrawer.example",
            {
              note: group.example.note,
              restNotePresent: String(Boolean(group.example.restNote)),
              restNote: group.example.restNote,
            },
          )}
        </Typography>
      </Stack>
      {onEdit ? (
        <EditIconButton
          aria-label={translate(
            "dataImportExport.suishoujiImport.noteMerchantDrawer.editName",
            { name },
          )}
          onClick={onEdit}
          size="small"
        />
      ) : null}
      <Checkbox
        checked={checked}
        onChange={onToggle}
        slotProps={{
          input: {
            "aria-label": translate(
              "dataImportExport.suishoujiImport.noteMerchantDrawer.checkboxLabel",
              { name },
            ),
          },
        }}
      />
    </Stack>
  );
}

/** 随手记备注里识别出的商家：认识的默认采用，「可能是商家」由用户勾选、可改名（#876）。 */
export function SuishoujiNoteMerchantDrawer({
  accepted,
  groups,
  onClose,
  onConfirm,
  open,
  sessionId,
}: SuishoujiNoteMerchantDrawerProps) {
  const editTitleId = useId();
  const [draft, setDraft] = useState(() => createDraft(groups, accepted));
  const [activeSessionId, setActiveSessionId] = useState(sessionId);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  // 打开新一轮时同步重设草稿，避免重新挂载 Modal 打断退出动画。
  if (activeSessionId !== sessionId) {
    setActiveSessionId(sessionId);
    setDraft(createDraft(groups, accepted));
    setEditingKey(null);
  }

  const knownGroups = groups.filter((group) => group.known);
  const candidateGroups = groups.filter((group) => !group.known);
  const candidateRowCount = candidateGroups.reduce(
    (total, group) => total + group.rowCount,
    0,
  );
  const allCandidatesChecked = candidateGroups.every((group) =>
    draft.checked.has(group.key),
  );

  function nameOf(group: SuishoujiNoteMerchantGroup) {
    return draft.names.get(group.key) ?? group.merchantName;
  }

  function toggle(key: string) {
    setDraft((current) => {
      const checked = new Set(current.checked);
      if (!checked.delete(key)) checked.add(key);
      return { ...current, checked };
    });
  }

  function toggleAllCandidates() {
    setDraft((current) => {
      const checked = new Set(current.checked);
      candidateGroups.forEach((group) =>
        allCandidatesChecked
          ? checked.delete(group.key)
          : checked.add(group.key),
      );
      return { ...current, checked };
    });
  }

  function startEdit(group: SuishoujiNoteMerchantGroup) {
    setEditingKey(group.key);
    setEditingName(nameOf(group));
    setEditError(null);
  }

  function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingKey) return;
    const name = editingName.trim();
    if (!name) {
      setEditError(
        translate(
          "dataImportExport.suishoujiImport.noteMerchantDrawer.nameRequired",
        ),
      );
      return;
    }
    const key = editingKey;
    // 改了名字就是要当作商家，顺便勾上。
    setDraft((current) => ({
      checked: new Set(current.checked).add(key),
      names: new Map(current.names).set(key, name),
    }));
    setEditingKey(null);
  }

  function confirm() {
    onConfirm(
      new Map(
        groups
          .filter((group) => draft.checked.has(group.key))
          .map((group) => [group.key, nameOf(group)]),
      ),
    );
  }

  function renderRows(
    rows: readonly SuishoujiNoteMerchantGroup[],
    editable: boolean,
  ) {
    return (
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {rows.map((group) => (
          <GroupRow
            key={group.key}
            checked={draft.checked.has(group.key)}
            group={group}
            name={nameOf(group)}
            onEdit={editable ? () => startEdit(group) : undefined}
            onToggle={() => toggle(group.key)}
          />
        ))}
      </Box>
    );
  }

  return (
    <>
      <BottomEditorDrawer
        zIndex={appZIndex.bottomSheet}
        closeLabel={translate(
          "dataImportExport.suishoujiImport.noteMerchantDrawer.close",
        )}
        footer={
          <Button
            fullWidth
            onClick={confirm}
            sx={{ borderRadius: `${designTokens.radius.full}px` }}
            variant="contained"
          >
            {translate(
              "dataImportExport.suishoujiImport.noteMerchantDrawer.confirm",
            )}
          </Button>
        }
        onClose={onClose}
        open={open}
        title={translate(
          "dataImportExport.suishoujiImport.noteMerchantDrawer.title",
        )}
      >
        <Stack spacing={2}>
          {knownGroups.length > 0 ? (
            <Stack spacing={0.5}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {translate(
                  "dataImportExport.suishoujiImport.noteMerchantDrawer.knownTitle",
                )}
              </Typography>
              {renderRows(knownGroups, false)}
            </Stack>
          ) : null}
          {knownGroups.length > 0 && candidateGroups.length > 0 ? (
            <Divider />
          ) : null}
          {candidateGroups.length > 0 ? (
            <Stack spacing={0.5}>
              <Stack direction="row" sx={{ alignItems: "center" }}>
                <Typography variant="body2" sx={{ flex: 1, fontWeight: 700 }}>
                  {translate(
                    "dataImportExport.suishoujiImport.noteMerchantDrawer.candidateTitle",
                    { count: String(candidateRowCount) },
                  )}
                </Typography>
                <Button size="small" onClick={toggleAllCandidates}>
                  {allCandidatesChecked
                    ? translate(
                        "dataImportExport.suishoujiImport.noteMerchantDrawer.selectNone",
                      )
                    : translate(
                        "dataImportExport.suishoujiImport.noteMerchantDrawer.selectAll",
                      )}
                </Button>
              </Stack>
              {renderRows(candidateGroups, true)}
            </Stack>
          ) : null}
        </Stack>
      </BottomEditorDrawer>

      <KeyboardAwareDialog
        aria-labelledby={editTitleId}
        fullWidth
        maxWidth="xs"
        onClose={() => setEditingKey(null)}
        open={editingKey !== null}
      >
        <Box component="form" noValidate onSubmit={saveEdit}>
          <DialogTitle id={editTitleId}>
            {translate(
              "dataImportExport.suishoujiImport.noteMerchantDrawer.editTitle",
            )}
          </DialogTitle>
          <DialogContent>
            <TextField
              autoComplete="off"
              autoFocus
              error={Boolean(editError)}
              fullWidth
              helperText={editError ?? undefined}
              label={translate(
                "dataImportExport.suishoujiImport.noteMerchantDrawer.nameLabel",
              )}
              margin="dense"
              onChange={(event) => {
                setEditingName(event.target.value);
                setEditError(null);
              }}
              slotProps={{ htmlInput: { maxLength: merchantNameMaxLength } }}
              value={editingName}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={() => setEditingKey(null)}
              type="button"
              variant="outlined"
            >
              {translate(
                "dataImportExport.suishoujiImport.noteMerchantDrawer.cancel",
              )}
            </Button>
            <Button type="submit" variant="contained">
              {translate(
                "dataImportExport.suishoujiImport.noteMerchantDrawer.confirm",
              )}
            </Button>
          </DialogActions>
        </Box>
      </KeyboardAwareDialog>
    </>
  );
}
