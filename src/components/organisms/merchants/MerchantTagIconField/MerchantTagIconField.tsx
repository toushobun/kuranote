"use client";

import {
  merchantTagIconGroups,
  merchantTagIconOptions,
} from "config/merchantTagIcons";
import { merchantText } from "config/merchantText";
import { ItemIconField } from "molecules/ui/ItemIconField/ItemIconField";

type MerchantTagIconFieldProps = {
  onChange: (icon: string) => void;
  value: string;
};

export function MerchantTagIconField({
  onChange,
  value,
}: MerchantTagIconFieldProps) {
  return (
    <ItemIconField
      fieldLabel={merchantText.categoryIconLabel}
      groups={merchantTagIconGroups}
      inputName="icon"
      onChange={onChange}
      options={merchantTagIconOptions}
      searchPlaceholder="例如：超市、餐饮、旅行"
      value={value}
    />
  );
}
