"use client";

import { KuraItemIcon } from "atoms/icons";
import { translate } from "i18n/translate";
import type { LedgerSetupRegion } from "internal/ledger";
import { RegionPresetSelector } from "molecules/ui/RegionPresetSelector/RegionPresetSelector";
import type { buildMerchantChecklist } from "utils/merchantPresets";

export type MerchantPresetSelectorProps = ReturnType<
  typeof buildMerchantChecklist
> & {
  region: LedgerSetupRegion | null;
  additionalRegions: readonly LedgerSetupRegion[];
  onAdditionalRegionsChange: (regions: LedgerSetupRegion[]) => void;
  selectedKeys: readonly string[];
  onChange: (keys: string[]) => void;
  disabledKeys?: readonly string[];
  disabled?: boolean;
};

const messages = {
  checklist: {
    alsoIn: (groups: readonly string[]) =>
      translate("regionPreset.alsoIn", { groups: groups.join("、") }),
    get added() {
      return translate("merchantPreset.checklist.added");
    },
    groupCheckboxLabel: (name: string) =>
      translate("merchantPreset.checklist.groupCheckboxLabel", { name }),
    groupSelectedCount: (selected: number, total: number, added: number) =>
      translate("merchantPreset.checklist.groupSelectedCount", {
        selected: String(selected),
        total: String(total),
        addedPresent: String(Boolean(added)),
        added: String(added),
      }),
  },
  selectedCount: (selected: number) =>
    translate("regionPreset.merchantSelectedCount", {
      selected: String(selected),
    }),
  sharedHint: (region: LedgerSetupRegion) =>
    translate("regionPreset.sharedMerchants", { region }),
  title: (region: LedgerSetupRegion) =>
    translate("regionPreset.merchantGroup", { region }),
};

/** 商家预设：在第二地区首次勾选时登记追加地区（决定保存时的商家范围）。 */
export function MerchantPresetSelector({
  additionalRegions,
  groups,
  onAdditionalRegionsChange,
  ...props
}: MerchantPresetSelectorProps) {
  return (
    <RegionPresetSelector
      {...props}
      groups={groups.map((group) => ({
        ...group,
        icon: <KuraItemIcon fallback="tag-default" name={group.icon} />,
      }))}
      messages={messages}
      onSecondaryRegionSelect={(region) => {
        if (!additionalRegions.includes(region)) {
          onAdditionalRegionsChange([...additionalRegions, region]);
        }
      }}
    />
  );
}
