"use client";

import { categoryIconGroups, categoryIconOptions } from "config/categoryIcons";
import { translate } from "i18n/translate";
import { GroupedIconPicker } from "molecules/ui/GroupedIconPicker/GroupedIconPicker";

type CategoryIconFieldProps = {
  onChange: (icon: string) => void;
  value: string;
};

export function CategoryIconField({ onChange, value }: CategoryIconFieldProps) {
  return (
    <GroupedIconPicker
      fieldLabel={translate("categoryUi.CategoryIconField.fieldLabel")}
      groups={categoryIconGroups}
      inputName="iconName"
      onChange={onChange}
      options={categoryIconOptions}
      searchPlaceholder={translate("category.iconField.searchPlaceholder")}
      value={value}
    />
  );
}
