"use client";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { EmptyState } from "molecules/ui/EmptyState";
import { SectionGridPicker } from "molecules/transactions/SectionGridPicker/SectionGridPicker";
import { PickerGridCell } from "molecules/transactions/SectionGridPicker/PickerGridCell";
import { MerchantAvatar } from "organisms/merchants/MerchantAvatar/MerchantAvatar";
import { publicAssetUrl } from "utils/publicAssetUrl";
import { flowMessages as m } from "config/transactionStepFlowMessages";
import { useMerchantStep } from "./useMerchantStep";
import type { FlowMerchant, MerchantStepProps } from "./MerchantStep.types";

export function MerchantStep(props: MerchantStepProps) {
  const w = useMerchantStep(props);
  function merchantCells(merchants: FlowMerchant[]) {
    return merchants.map((merchant) => (
      <PickerGridCell
        key={merchant.id}
        label={merchant.name}
        icon={
          <MerchantAvatar
            size={48}
            toneKey={merchant.id}
            src={merchant.icon_url ?? undefined}
          />
        }
        selected={merchant.id === props.selectedMerchantId}
        onClick={() => props.onSelect(merchant)}
      />
    ));
  }
  return props.merchants.length === 0 ? (
    <EmptyState
      title={m.noMerchants}
      description={m.merchantHint}
      illustration={
        <Box
          component="img"
          alt=""
          src={publicAssetUrl(
            "/assets/kura-merchant-empty/merchant_empty_amber_warmth.png",
          )}
          sx={{ width: 180, maxWidth: "100%" }}
        />
      }
      action={
        (props.onAddPresets || props.onAddMerchant) && (
          <Stack spacing={2}>
            {props.onAddPresets && (
              <Button variant="contained" onClick={props.onAddPresets}>
                {m.presets}
              </Button>
            )}
            {props.onAddMerchant && (
              <Button
                variant="outlined"
                onClick={() => props.onAddMerchant?.()}
              >
                {m.addMerchant}
              </Button>
            )}
          </Stack>
        )
      }
    />
  ) : (
    <Stack spacing={1.5} sx={{ height: "100%", minHeight: 0 }}>
      <TextField
        fullWidth
        size="small"
        label={m.search}
        value={w.search}
        sx={{ flexShrink: 0 }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: w.search ? (
              <InputAdornment position="end">
                <IconButton
                  aria-label={m.clearMerchantSearch}
                  onClick={() => w.setSearch("")}
                  size="small"
                >
                  <CloseRoundedIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : null,
          },
        }}
        onChange={(event) => w.setSearch(event.target.value)}
      />
      {w.keyword ? (
        w.filtered.length ? (
          <SectionGridPicker
            key="search"
            hideSidebar
            sections={[
              {
                key: "search",
                label: m.searchResultCount(w.filtered.length),
                title: m.searchResultCount(w.filtered.length),
                content: merchantCells(w.filtered),
              },
            ]}
          />
        ) : (
          <Stack spacing={2} sx={{ textAlign: "center", py: 6 }}>
            <Typography>{m.notFound(w.keyword)}</Typography>
            {props.onAddMerchant && (
              <Button
                startIcon={<AddRoundedIcon />}
                variant="outlined"
                onClick={() => props.onAddMerchant?.(w.keyword)}
              >
                {m.addSearch(w.keyword)}
              </Button>
            )}
          </Stack>
        )
      ) : (
        <SectionGridPicker
          key="sections"
          sections={w.sections.map((section) => ({
            key: section.key,
            label: section.label,
            title: section.title,
            content: (
              <>
                {merchantCells(section.merchants)}
                {section.key !== "frequent" && props.onAddMerchant && (
                  <PickerGridCell
                    add
                    label={m.addMerchant}
                    onClick={() =>
                      props.onAddMerchant?.(
                        undefined,
                        section.tagId ? [section.tagId] : [],
                      )
                    }
                  />
                )}
              </>
            ),
          }))}
        />
      )}
    </Stack>
  );
}
