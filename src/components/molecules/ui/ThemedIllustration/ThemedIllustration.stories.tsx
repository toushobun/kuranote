import Stack from "@mui/material/Stack";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { UserThemeProvider } from "theme/UserThemeProvider";
import { userThemeKeys } from "theme/userThemeTokens";

import { ThemedIllustration } from "./ThemedIllustration";

const meta = {
  title: "Molecules/UI/ThemedIllustration",
  component: ThemedIllustration,
  args: {
    alt: "小店和门口的猫咪",
    assetPath: "/assets/kura-merchant-empty/merchant_empty",
    sx: { maxWidth: "100%", width: 240 },
  },
} satisfies Meta<typeof ThemedIllustration>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllThemes: Story = {
  name: "全部主题",
  render: (args) => (
    <Stack direction="row" sx={{ flexWrap: "wrap", gap: 2 }}>
      {userThemeKeys.map((themeKey) => (
        <UserThemeProvider key={themeKey} initialThemeKey={themeKey}>
          <ThemedIllustration {...args} />
        </UserThemeProvider>
      ))}
    </Stack>
  ),
};
