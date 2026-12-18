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
      helperText="选择能代表商家业态的图标，方便快速筛选。"
      inputName="icon"
      onChange={onChange}
      options={merchantTagIconOptions}
      searchPlaceholder="例如：超市、餐饮、旅行"
      value={value}
    />
  );
}
