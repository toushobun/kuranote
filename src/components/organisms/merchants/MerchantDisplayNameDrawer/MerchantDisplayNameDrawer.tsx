"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState, type KeyboardEvent } from "react";

import { translate } from "i18n/translate";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import { designTokens } from "theme/theme";
import { amountKeypadZIndex } from "theme/zIndex";
import { merchantAliasMaxLength } from "config/merchantLimits";

export type MerchantAliasDraft = { id: string; alias: string };

/** 抽屉里新加、尚未保存的别名 id 前缀。 */
export const newMerchantAliasIdPrefix = "new:";

type MerchantDisplayNameDrawerProps = {
  aliases: MerchantAliasDraft[];
  merchantName: string;
  open: boolean;
  sessionId: number;
  onClose: () => void;
  onConfirm: (
    aliases: MerchantAliasDraft[],
    preferredAliasId: string | null,
  ) => void;
  preferredAliasId: string | null;
};

const rowSx = {
  alignItems: "center",
  display: "flex",
  gap: 1,
  minHeight: 56,
  px: 2,
  py: 1,
} as const;

export function MerchantDisplayNameDrawer({
  aliases,
  merchantName,
  onClose,
  onConfirm,
  open,
  preferredAliasId,
  sessionId,
}: MerchantDisplayNameDrawerProps) {
  const confirm = useConfirmDialog();
  const [draftAliases, setDraftAliases] = useState(aliases);
  const [selectedId, setSelectedId] = useState<string | null>(preferredAliasId);
  const [newAlias, setNewAlias] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [activeSessionId, setActiveSessionId] = useState(sessionId);

  // 调整会话时同步重设抽屉草稿，避免重新挂载 Modal 打断退出动画。
  if (activeSessionId !== sessionId) {
    setActiveSessionId(sessionId);
    setDraftAliases(aliases);
    setSelectedId(preferredAliasId);
    setNewAlias("");
    setError(null);
  }

  function addAlias() {
    const value = newAlias.trim();
    if (!value) {
      setError(translate("merchant.aliasEmptyError"));
      return;
    }
    const normalized = value.toLowerCase();
    if (
      normalized === merchantName.trim().toLowerCase() ||
      draftAliases.some((alias) => alias.alias.toLowerCase() === normalized)
    ) {
      setError(translate("merchant.aliasDuplicateError"));
      return;
    }
    setDraftAliases((current) => [
      ...current,
      { id: `${newMerchantAliasIdPrefix}${crypto.randomUUID()}`, alias: value },
    ]);
    setNewAlias("");
    setError(null);
  }

  function addOnEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    addAlias();
  }

  async function removeAlias(alias: MerchantAliasDraft) {
    const accepted = await confirm({
      title: translate("merchant.archiveAliasConfirmTitleFor", {
        name: alias.alias,
      }),
      confirmLabel: translate("merchant.deleteAlias"),
      cancelLabel: translate("merchant.cancel"),
      tone: "delete",
    });
    if (!accepted) return;
    setDraftAliases((current) =>
      current.filter((item) => item.id !== alias.id),
    );
    setSelectedId((current) => (current === alias.id ? null : current));
  }

  function nameRow(label: string, id: string | null) {
    const selected = selectedId === id;
    return (
      <ButtonBase
        aria-label={translate("merchant.displayNameOptionLabel", {
          selected: String(selected),
          name: label,
        })}
        aria-pressed={selected}
        onClick={() => setSelectedId(id)}
        sx={{
          ...rowSx,
          justifyContent: "flex-start",
          textAlign: "left",
          width: "100%",
          "&:active": { bgcolor: "action.selected" },
          "@media (hover: hover)": {
            "&:hover": { bgcolor: "action.hover" },
          },
        }}
      >
        <Box sx={{ width: 24, flexShrink: 0 }}>
          {selected ? (
            <CheckRoundedIcon fontSize="small" sx={{ color: "primary.main" }} />
          ) : null}
        </Box>
        <Typography
          sx={{
            color: selected ? "primary.main" : "text.primary",
            fontWeight: selected ? 800 : 400,
            minWidth: 0,
            overflowWrap: "anywhere",
          }}
        >
          {label}
        </Typography>
      </ButtonBase>
    );
  }

  return (
    <BottomEditorDrawer
      closeLabel={translate("merchant.closeDisplayName")}
      footer={
        <Button
          fullWidth
          onClick={() => onConfirm(draftAliases, selectedId)}
          sx={{ borderRadius: `${designTokens.radius.full}px` }}
          variant="contained"
        >
          {translate("merchant.confirmDisplayName")}
        </Button>
      }
      onClose={onClose}
      open={open}
      title={translate("merchant.preferredTitle")}
      zIndex={amountKeypadZIndex}
    >
      <Stack spacing={2}>
        <Typography color="textSecondary" variant="body2">
          {translate("merchant.preferredHelper")}
        </Typography>

        <Stack spacing={0.75}>
          <Typography variant="subtitle2">
            {translate("merchant.formalNameTitle")}
          </Typography>
          <Box
            sx={{
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              borderRadius: `${designTokens.radius.item}px`,
              overflow: "hidden",
            }}
          >
            {nameRow(merchantName, null)}
          </Box>
        </Stack>
        <Stack spacing={0.75}>
          <Typography variant="subtitle2">
            {translate("merchant.aliasLabel")}
          </Typography>
          {draftAliases.length ? (
            <Box
              sx={{
                bgcolor: "background.paper",
                border: 1,
                borderColor: "divider",
                borderRadius: `${designTokens.radius.item}px`,
                overflow: "hidden",
              }}
            >
              {draftAliases.map((alias, index) => (
                <Stack
                  key={alias.id}
                  direction="row"
                  sx={{
                    alignItems: "center",
                    borderTop: index ? 1 : 0,
                    borderColor: "divider",
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    {nameRow(alias.alias, alias.id)}
                  </Box>
                  <IconButton
                    aria-label={translate("merchant.removeAliasLabel", {
                      name: alias.alias,
                    })}
                    onClick={() => void removeAlias(alias)}
                    size="small"
                    sx={{ bgcolor: "action.hover", mr: 1.5 }}
                  >
                    <CloseRoundedIcon fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
            </Box>
          ) : (
            <Typography color="textSecondary" variant="body2">
              {translate("merchant.aliasEmptyHint")}
            </Typography>
          )}
        </Stack>

        <Stack spacing={0.5}>
          <Stack direction="row" spacing={1}>
            <TextField
              autoComplete="off"
              error={Boolean(error)}
              fullWidth
              onBlur={() => {
                if (newAlias.length > 0 && !newAlias.trim())
                  setError(translate("merchant.aliasEmptyError"));
              }}
              onChange={(event) => {
                setNewAlias(event.target.value);
                setError(null);
              }}
              onKeyDown={addOnEnter}
              placeholder={translate("merchant.newAliasPlaceholder")}
              size="small"
              slotProps={{
                htmlInput: {
                  "aria-label": translate("merchant.newAliasPlaceholder"),
                  maxLength: merchantAliasMaxLength,
                },
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: `${designTokens.radius.item}px`,
                },
              }}
              value={newAlias}
            />
            <Button
              disabled={!newAlias.trim()}
              onClick={addAlias}
              startIcon={<AddRoundedIcon />}
              sx={{
                borderRadius: `${designTokens.radius.item}px`,
                flexShrink: 0,
              }}
              variant="outlined"
            >
              {translate("merchant.addAliasShort")}
            </Button>
          </Stack>
          {error ? (
            <Typography color="error" role="alert" variant="caption">
              {error}
            </Typography>
          ) : null}
        </Stack>
      </Stack>
    </BottomEditorDrawer>
  );
}
