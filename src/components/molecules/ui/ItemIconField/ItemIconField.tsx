"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { designTokens } from "theme/theme";
import { userThemeCardBorderSx } from "theme/userThemeCardSx";
import { KuraItemIcon } from "atoms/icons";
import { SearchNoResults } from "molecules/ui/SearchNoResults";
import { translate } from "i18n/translate";

export type ItemIconOption = {
  /** KuraNote 图标 key */
  icon: string;
  groupId: string;
  keywords: readonly string[];
  label: string;
};

export type ItemIconGroup = { id: string; label: string; groupIcon?: string };

/** 图标 key 对应的选项名称（用于读屏）；不在选项里时原样返回 key。 */
export function getItemIconLabel(
  options: readonly ItemIconOption[],
  icon: string,
) {
  return options.find((option) => option.icon === icon)?.label ?? icon;
}

/** 按名称和关键词搜索图标选项（不区分大小写）；空关键词返回全部。 */
export function filterItemIconOptionsByQuery<T extends ItemIconOption>(
  options: readonly T[],
  query: string,
): T[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (normalizedQuery.length === 0) return [...options];
  return options.filter(
    (option) =>
      option.label.toLocaleLowerCase().includes(normalizedQuery) ||
      option.keywords.some((keyword) =>
        keyword.toLocaleLowerCase().includes(normalizedQuery),
      ),
  );
}

type ItemIconFieldProps = {
  fieldLabel: string;
  groups: readonly ItemIconGroup[];
  inputName: string;
  onChange: (icon: string) => void;
  options: readonly ItemIconOption[];
  searchPlaceholder: string;
  value: string;
};

export function ItemIconField({
  fieldLabel,
  groups,
  inputName,
  onChange,
  options,
  searchPlaceholder,
  value,
}: ItemIconFieldProps) {
  const [open, setOpen] = useState(false);
  const [draftValue, setDraftValue] = useState(value);
  const [groupFilter, setGroupFilter] = useState("all");
  const [query, setQuery] = useState("");

  function openPicker() {
    setDraftValue(value);
    setGroupFilter("all");
    setQuery("");
    setOpen(true);
  }

  const visibleOptions = filterItemIconOptionsByQuery(options, query).filter(
    (option) => groupFilter === "all" || option.groupId === groupFilter,
  );

  return (
    <>
      <input name={inputName} type="hidden" value={value} />
      <Stack spacing={1.5}>
        <Typography component="span" sx={{ fontWeight: 700 }}>
          {fieldLabel}
        </Typography>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <Box
            aria-label={translate("sharedUi.ItemIconField.currentIcon", {
              fieldLabel,
              iconLabel: getItemIconLabel(options, value),
            })}
            sx={{
              alignItems: "center",
              bgcolor: "var(--user-theme-icon-badge-bg)",
              ...userThemeCardBorderSx,
              borderRadius: `${designTokens.radius.sm}px`,
              display: "flex",
              fontSize: "2.5rem",
              height: 88,
              justifyContent: "center",
              width: 88,
            }}
          >
            <KuraItemIcon name={value} />
          </Box>
          <Button onClick={openPicker} type="button" variant="outlined">
            {translate("sharedUi.ItemIconField.title")}
          </Button>
        </Stack>
      </Stack>

      <KeyboardAwareDialog
        fullWidth
        maxWidth="sm"
        onClose={() => setOpen(false)}
        open={open}
      >
        <DialogTitle>{translate("sharedUi.ItemIconField.title")}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <TextField
              fullWidth
              label={translate("sharedUi.ItemIconField.searchLabel")}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon />
                    </InputAdornment>
                  ),
                },
              }}
              value={query}
            />
            <Stack
              direction="row"
              spacing={1}
              sx={{ overflowX: "auto", pb: 0.5 }}
            >
              <Chip
                color={groupFilter === "all" ? "primary" : "default"}
                label={translate("sharedUi.ItemIconField.all")}
                onClick={() => setGroupFilter("all")}
                sx={groupFilter === "all" ? selectedGroupChipSx : groupChipSx}
                variant={groupFilter === "all" ? "filled" : "outlined"}
              />
              {groups.map((group) => (
                <Chip
                  color={groupFilter === group.id ? "primary" : "default"}
                  key={group.id}
                  label={group.label}
                  onClick={() => setGroupFilter(group.id)}
                  sx={
                    groupFilter === group.id ? selectedGroupChipSx : groupChipSx
                  }
                  variant={groupFilter === group.id ? "filled" : "outlined"}
                />
              ))}
            </Stack>
            {visibleOptions.length > 0 ? (
              <Box
                sx={{
                  display: "grid",
                  gap: 1.25,
                  gridTemplateColumns: {
                    xs: "repeat(5, minmax(0, 1fr))",
                    sm: "repeat(7, minmax(0, 1fr))",
                  },
                }}
              >
                {visibleOptions.map((option) => {
                  const selected = draftValue === option.icon;
                  return (
                    <ButtonBase
                      aria-label={translate(
                        "sharedUi.ItemIconField.selectIcon",
                        {
                          label: option.label,
                        },
                      )}
                      aria-pressed={selected}
                      key={`${option.groupId}-${option.icon}`}
                      onClick={() => setDraftValue(option.icon)}
                      sx={{
                        aspectRatio: "1 / 1",
                        bgcolor: selected
                          ? "var(--user-theme-icon-badge-bg)"
                          : "background.paper",
                        border: 2,
                        borderColor: selected
                          ? "primary.main"
                          : "var(--user-theme-card-border)",
                        borderRadius: `${designTokens.radius.item}px`,
                        fontSize: "2rem",
                        position: "relative",
                      }}
                    >
                      <KuraItemIcon name={option.icon} />
                      {selected ? (
                        <Box
                          sx={{
                            alignItems: "center",
                            bgcolor: "primary.main",
                            borderRadius: "50%",
                            color: "primary.contrastText",
                            display: "flex",
                            height: 20,
                            justifyContent: "center",
                            position: "absolute",
                            right: 4,
                            top: 4,
                            width: 20,
                          }}
                        >
                          <CheckRoundedIcon sx={{ fontSize: 14 }} />
                        </Box>
                      ) : null}
                    </ButtonBase>
                  );
                })}
              </Box>
            ) : (
              <SearchNoResults />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} type="button">
            {translate("sharedUi.ItemIconField.cancel")}
          </Button>
          <Button
            onClick={() => {
              onChange(draftValue);
              setOpen(false);
            }}
            type="button"
            variant="contained"
          >
            {translate("sharedUi.ItemIconField.confirm")}
          </Button>
        </DialogActions>
      </KeyboardAwareDialog>
    </>
  );
}

const groupChipSx = {
  "@media (hover: hover)": {
    "&&.MuiChip-clickable:hover": { bgcolor: "action.hover" },
  },
  "@media (hover: none)": {
    "&&.MuiChip-clickable": { bgcolor: "transparent" },
  },
};

const selectedGroupChipSx = {
  "@media (hover: hover)": {
    "&&.MuiChip-clickable:hover": { bgcolor: "primary.main" },
  },
  "@media (hover: none)": {
    "&&.MuiChip-clickable": { bgcolor: "primary.main" },
  },
};
