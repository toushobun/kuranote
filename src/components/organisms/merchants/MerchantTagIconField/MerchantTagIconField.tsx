"use client";

import {
  merchantTagIconGroups,
  merchantTagIconOptions,
} from "config/merchantTagIcons";
import { translate } from "i18n/translate";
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
      fieldLabel={translate("merchant.categoryIconLabel")}
      groups={merchantTagIconGroups}
      inputName="icon"
      onChange={onChange}
      options={merchantTagIconOptions}
      searchPlaceholder={translate(
        "merchantUi.MerchantTagIconField.searchPlaceholder",
      )}
      value={value}
    />
  );
}
