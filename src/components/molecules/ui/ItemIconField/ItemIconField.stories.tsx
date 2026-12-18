import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { ThemeProvider } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { type CSSProperties, useState } from "react";

import { createDynamicMuiTheme } from "providers/DynamicMuiThemeProvider";
import { getUserThemeCssVariables } from "theme/userThemeCssVariables";
import { userThemeKeys, userThemeTokens } from "theme/userThemeTokens";

import { ItemIconField } from "./ItemIconField";

const itemIconFieldArgs = {
  fieldLabel: "标签图标",
  groups: [{ id: "shop", label: "零售" }],
  helperText: "选择一个便于识别的图标。",
  inputName: "icon",
  onChange: () => {},
  options: [
    { icon: "supermarket", groupId: "shop", keywords: ["采购"], label: "超市" },
    {
      icon: "convenience-store",
      groupId: "shop",
      keywords: ["商店"],
      label: "便利店",
    },
  ],
  searchPlaceholder: "例如：超市",
  value: "supermarket",
};

function ItemIconFieldThemePreview() {
  return (
    <Stack spacing={1.5}>
      {userThemeKeys.map((themeKey) => {
        const token = userThemeTokens[themeKey];

        return (
          <ThemeProvider key={themeKey} theme={createDynamicMuiTheme(themeKey)}>
            <Box
              style={getUserThemeCssVariables(themeKey) as CSSProperties}
              sx={{
                bgcolor: "background.default",
                border: 1,
                borderColor: "divider",
                borderRadius: 2,
                p: 2,
              }}
            >
              <Stack spacing={1}>
                <Typography sx={{ fontWeight: 700 }}>{token.name}</Typography>
                <ItemIconField {...itemIconFieldArgs} />
              </Stack>
            </Box>
          </ThemeProvider>
        );
      })}
    </Stack>
  );
}

const meta = {
  title: "Molecules/UI/ItemIconField",
  component: ItemIconField,
  args: itemIconFieldArgs,
  render: function ItemIconFieldStory(args) {
    const [value, setValue] = useState(args.value);
    return <ItemIconField {...args} onChange={setValue} value={value} />;
  },
} satisfies Meta<typeof ItemIconField>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "图标选择器" };

export const MultipleThemes: Story = {
  name: "全部个人主题对比",
  render: () => <ItemIconFieldThemePreview />,
};
