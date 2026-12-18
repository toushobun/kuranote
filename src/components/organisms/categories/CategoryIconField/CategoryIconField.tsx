"use client";

import { categoryIconGroups, categoryIconOptions } from "config/categoryIcons";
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
      helperText="从内置图标库中选择，方便在记账时快速识别分类。"
      inputName="iconName"
      onChange={onChange}
      options={categoryIconOptions}
      value={value}
    />
  );
}
