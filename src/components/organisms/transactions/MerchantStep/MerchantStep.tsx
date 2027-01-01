"use client";
import { defaultPickerColumns } from "internal/user";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { EmptyState } from "molecules/ui/EmptyState";
import { ThemedIllustration } from "molecules/ui/ThemedIllustration/ThemedIllustration";
import { PickerSearchField } from "molecules/transactions/PickerSearchField/PickerSearchField";
import { SectionGridPicker } from "molecules/transactions/SectionGridPicker/SectionGridPicker";
import {
  PickerGridCell,
  pickerGridMetrics,
} from "molecules/transactions/SectionGridPicker/PickerGridCell";
import { KuraItemIcon } from "atoms/icons";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { translate } from "i18n/translate";
import { useMerchantStep } from "./useMerchantStep";
import type { FlowMerchant, MerchantStepProps } from "./MerchantStep.types";
import { SearchNoResults } from "molecules/ui/SearchNoResults";

export function MerchantStep(props: MerchantStepProps) {
  const w = useMerchantStep(props);
  const columns = props.columns ?? defaultPickerColumns;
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
            size={pickerGridMetrics(columns).icon}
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
      title={translate("transactionStepFlow.flow.noMerchants")}
      illustration={
        <ThemedIllustration
          alt=""
          assetPath="/assets/kura-merchant-empty/merchant_empty"
          sx={{ width: 180, maxWidth: "100%" }}
        />
      }
      action={
        (props.onAddPresets || props.onAddMerchant) && (
          <Stack spacing={2}>
            {props.onAddPresets && (
              <Button variant="contained" onClick={props.onAddPresets}>
                {translate("transactionStepFlow.flow.presets")}
              </Button>
            )}
            {props.onAddMerchant && (
              <Button
                variant="outlined"
                onClick={() => props.onAddMerchant?.()}
              >
                {translate("transactionStepFlow.flow.addMerchant")}
              </Button>
            )}
          </Stack>
        )
      }
    />
  ) : (
    <Stack spacing={1.5} sx={{ height: "100%", minHeight: 0 }}>
      <PickerSearchField
        placeholder={translate("transactionStepFlow.flow.search")}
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
                label: translate("transactionStepFlow.flow.searchResultCount", {
                  count: String(w.filtered.length),
                }),
                title: translate("transactionStepFlow.flow.searchResultCount", {
                  count: String(w.filtered.length),
                }),
                content: w.filtered.map(({ merchant, subtitle }) =>
                  merchantCell(merchant, subtitle),
                ),
              },
            ]}
          />
        ) : (
          <SearchNoResults
            action={
              props.onAddMerchant ? (
                <Button
                  startIcon={<AddRoundedIcon />}
                  variant="outlined"
                  onClick={() => props.onAddMerchant?.(w.keyword)}
                >
                  {translate("transactionStepFlow.flow.addSearch", {
                    keyword: w.keyword,
                  })}
                </Button>
              ) : null
            }
          />
        )
      ) : (
        <SectionGridPicker
          key="sections"
          columns={columns}
          initialSectionKey={w.selectedSectionKey}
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
