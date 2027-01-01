"use client";

import { categoryIconGroups, categoryIconOptions } from "config/categoryIcons";
import { categoryIconFieldMessages } from "config/categoryMessages";
import { GroupedIconPicker } from "molecules/ui/GroupedIconPicker/GroupedIconPicker";

type CategoryIconFieldProps = {
  onChange: (icon: string) => void;
  value: string;
};

export function CategoryIconField({ onChange, value }: CategoryIconFieldProps) {
  return (
    <GroupedIconPicker
      fieldLabel="分类图标"
      groups={categoryIconGroups}
      inputName="iconName"
      onChange={onChange}
      options={categoryIconOptions}
      searchPlaceholder={categoryIconFieldMessages.searchPlaceholder}
      value={value}
    />
  );
}
