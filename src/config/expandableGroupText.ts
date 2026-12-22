export const expandableGroupText = {
  toggleLabel: (name: string, expanded: boolean) =>
    `${expanded ? "收起" : "展开"}${name}`,
} as const;
