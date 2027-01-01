"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useId, useState } from "react";

import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import { SearchNoResults } from "molecules/ui/SearchNoResults";
import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { designTokens } from "theme/theme";
import {
  filterItemIconOptionsByQuery,
  getItemIconLabel,
  type ItemIconGroup,
  type ItemIconOption,
} from "../ItemIconField/ItemIconField";
import { KuraItemIcon } from "atoms/icons";
import { translate } from "i18n/translate";

export type GroupedIconPickerProps = {
  fieldLabel: string;
  groups: readonly ItemIconGroup[];
  inputName: string;
  onChange: (icon: string) => void;
  options: readonly ItemIconOption[];
  searchPlaceholder: string;
  value: string;
};

export function GroupedIconPicker({
  fieldLabel,
  groups,
  inputName,
  onChange,
  options,
  searchPlaceholder,
  value,
}: GroupedIconPickerProps) {
  const id = useId();
  const [draftValue, setDraftValue] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const isSearching = query.trim().length > 0;
  const matchedOptions = filterItemIconOptionsByQuery(options, query);
  const sections = groups
    .map((group) => ({
      ...group,
      options: matchedOptions.filter((option) => option.groupId === group.id),
    }))
    .filter((group) => !isSearching || group.options.length > 0);
  const canConfirm = options.some((option) => option.icon === draftValue);
  const openPicker = () => {
    setQuery("");
    setDraftValue(value);
  };
  const closePicker = () => setDraftValue(null);
  useBackLayer(draftValue !== null, closePicker, 1);

  return (
    <>
      <input type="hidden" name={inputName} value={value} />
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
            aria-label={translate("sharedUi.GroupedIconPicker.currentIcon", {
              fieldLabel,
              iconLabel: getItemIconLabel(options, value),
            })}
            sx={{
              bgcolor: "primary.light",
              borderRadius: `${designTokens.radius.sm}px`,
              p: 1.5,
              typography: "h4",
              flexShrink: 0,
            }}
          >
            <KuraItemIcon name={value} />
          </Box>
          <Button
            aria-haspopup="dialog"
            onClick={openPicker}
            type="button"
            variant="outlined"
            sx={{ flexShrink: 0 }}
          >
            {translate("sharedUi.GroupedIconPicker.title")}
          </Button>
        </Stack>
      </Stack>
      <KeyboardAwareDialog
        fullWidth
        maxWidth="sm"
        slotProps={{ paper: { sx: { maxHeight: "70dvh" } } }}
        open={draftValue !== null}
        onClose={closePicker}
        aria-labelledby={`${id}-title`}
      >
        <DialogTitle id={`${id}-title`}>
          {translate("sharedUi.GroupedIconPicker.title")}
        </DialogTitle>
        <Box sx={{ px: 3, pb: 2 }}>
          <TextField
            fullWidth
            label={translate("sharedUi.GroupedIconPicker.searchLabel")}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            size="small"
            slotProps={{
              htmlInput: { enterKeyHint: "search" },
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
        </Box>
        <DialogContent dividers>
          {isSearching && sections.length === 0 && <SearchNoResults />}
          <Stack spacing={2.5}>
            {sections.map((group, index) => (
              <Box
                component="section"
                aria-labelledby={`${id}-group-${index}`}
                key={group.id}
              >
                <Typography
                  component="h3"
                  variant="subtitle1"
                  id={`${id}-group-${index}`}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mb: 1.5,
                    fontWeight: 700,
                  }}
                >
                  {group.groupIcon && (
                    <Box component="span" aria-hidden="true" sx={{ mr: 1 }}>
                      <KuraItemIcon name={group.groupIcon} />
                    </Box>
                  )}
                  {group.label}{" "}
                  <Box component="span" sx={{ ml: "auto" }}>
                    {translate("sharedUi.GroupedIconPicker.iconCount", {
                      count: String(group.options.length),
                    })}
                  </Box>
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gap: 1.25,
                    gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                  }}
                >
                  {group.options.map((option) => (
                    <ButtonBase
                      key={option.icon}
                      type="button"
                      aria-label={translate(
                        "sharedUi.GroupedIconPicker.selectIcon",
                        { label: option.label },
                      )}
                      aria-pressed={draftValue === option.icon}
                      onClick={() => setDraftValue(option.icon)}
                      sx={{
                        aspectRatio: "1",
                        border: 2,
                        borderColor:
                          draftValue === option.icon
                            ? "primary.main"
                            : "divider",
                        bgcolor:
                          draftValue === option.icon
                            ? "primary.light"
                            : "background.paper",
                        borderRadius: `${designTokens.radius.item}px`,
                        fontSize: "2rem",
                        position: "relative",
                        "&.Mui-focusVisible": {
                          outline: "2px solid",
                          outlineColor: "primary.main",
                          outlineOffset: 2,
                        },
                      }}
                    >
                      <KuraItemIcon name={option.icon} />
                      {draftValue === option.icon && (
                        <CheckRoundedIcon
                          color="primary"
                          fontSize="small"
                          sx={{ position: "absolute", right: 0.5, top: 0.5 }}
                        />
                      )}
                    </ButtonBase>
                  ))}
                </Box>
              </Box>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions disableSpacing sx={{ p: 2 }}>
          <Stack direction="row" spacing={2} sx={{ width: "100%" }}>
            <Button
              fullWidth
              type="button"
              onClick={closePicker}
              variant="outlined"
            >
              {translate("sharedUi.GroupedIconPicker.cancel")}
            </Button>
            <PrimaryActionButton
              fullWidth
              type="button"
              disabled={!canConfirm}
              onClick={() => {
                if (draftValue !== null && canConfirm) onChange(draftValue);
                closePicker();
              }}
            >
              {translate("sharedUi.GroupedIconPicker.confirm")}
            </PrimaryActionButton>
          </Stack>
        </DialogActions>
      </KeyboardAwareDialog>
    </>
  );
}
