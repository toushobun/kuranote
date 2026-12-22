"use client";
import { useLayoutEffect } from "react";
import { defaultPickerColumns } from "internal/user";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { EmptyState } from "molecules/ui/EmptyState";
import { PickerSearchField } from "molecules/transactions/PickerSearchField/PickerSearchField";
import { SectionGridPicker } from "molecules/transactions/SectionGridPicker/SectionGridPicker";
import { PickerGridCell } from "molecules/transactions/SectionGridPicker/PickerGridCell";
import { KuraItemIcon } from "atoms/icons";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { publicAssetUrl } from "utils/publicAssetUrl";
import { flowMessages as m } from "config/transactionStepFlowMessages";
import { useMerchantStep } from "./useMerchantStep";
import type { FlowMerchant, MerchantStepProps } from "./MerchantStep.types";

export function MerchantStep(props: MerchantStepProps) {
  const w = useMerchantStep(props);
  const columns = props.columns ?? defaultPickerColumns;
  const { onActiveTagChange } = props;
  useLayoutEffect(() => {
    if (w.keyword || props.merchants.length === 0)
      onActiveTagChange?.(undefined);
  }, [w.keyword, props.merchants.length, onActiveTagChange]);
  function merchantCell(merchant: FlowMerchant, subtitle?: string) {
    return (
      <PickerGridCell
        key={merchant.id}
        columns={columns}
        label={merchant.name}
        subtitle={subtitle}
        icon={
          <EntityAvatar
            kind="merchant"
            name={merchant.name}
            size={columns === 4 ? 40 : 48}
            toneKey={merchant.id}
            iconUrl={merchant.icon_url}
          />
        }
        selected={merchant.id === props.selectedMerchantId}
        onClick={() => props.onSelect(merchant)}
      />
    );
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
      <PickerSearchField
        placeholder={m.search}
        value={w.search}
        onChange={w.setSearch}
      />
      {w.keyword ? (
        w.filtered.length ? (
          <SectionGridPicker
            key="search"
            columns={columns}
            hideSidebar
            sections={[
              {
                key: "search",
                label: m.searchResultCount(w.filtered.length),
                title: m.searchResultCount(w.filtered.length),
                content: w.filtered.map(({ merchant, subtitle }) =>
                  merchantCell(merchant, subtitle),
                ),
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
          columns={columns}
          initialSectionKey={w.selectedSectionKey}
          onActiveChange={(key) =>
            onActiveTagChange?.(
              w.sections.find((section) => section.key === key)?.tagId,
            )
          }
          sections={w.sections.map((section) => ({
            key: section.key,
            label: section.label,
            title: section.icon ? (
              <>
                <KuraItemIcon fallback="tag-default" name={section.icon} />{" "}
                {section.title}
              </>
            ) : (
              section.title
            ),
            content: section.merchants.map((merchant) =>
              merchantCell(merchant),
            ),
          }))}
        />
      )}
    </Stack>
  );
}
