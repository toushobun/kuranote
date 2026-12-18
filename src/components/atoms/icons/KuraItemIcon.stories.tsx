import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { KURA_ITEM_ICON_NAMES } from "config/kuraItemIcons";

import { KuraItemIcon } from "./KuraItemIcon";
import { getKuraItemIconSrc } from "./kuraItemIconRegistry";

const meta = {
  title: "Atoms/Icons/KuraItemIcon",
  component: KuraItemIcon,
  args: {
    name: "supermarket",
  },
} satisfies Meta<typeof KuraItemIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "有图标（超市）",
};

export const UnknownName: Story = {
  name: "不在清单里的 key 显示默认图标",
  args: { name: "unknown-icon" },
};

const sampleIcons = [
  "dining",
  "supermarket",
  "train",
  "home",
  "medicine",
  "income",
  "cash",
  "bank",
  "credit-card",
  "convenience-store",
  "parcel",
];

export const FontSizes: Story = {
  name: "跟随字号",
  render: () => (
    <Stack spacing={1.5} sx={{ p: 2 }}>
      {["1rem", "1.5rem", "2rem"].map((fontSize) => (
        <Typography key={fontSize} sx={{ fontSize }}>
          {sampleIcons.map((name) => (
            <KuraItemIcon key={name} name={name} />
          ))}
        </Typography>
      ))}
    </Stack>
  ),
};

export const AllItemIcons: Story = {
  name: "全部 KuraNote 物件图标",
  render: () => (
    <Box
      sx={{
        display: "grid",
        gap: 1.5,
        gridTemplateColumns: "repeat(auto-fill, minmax(72px, 1fr))",
        p: 2,
      }}
    >
      {KURA_ITEM_ICON_NAMES.map((name) => (
        <Stack key={name} spacing={0.5} sx={{ alignItems: "center" }}>
          <Box
            alt=""
            component="img"
            src={getKuraItemIconSrc(name)}
            sx={{ height: 40, width: 40 }}
          />
          <Typography sx={{ fontSize: 10, textAlign: "center" }}>
            {name}
          </Typography>
        </Stack>
      ))}
    </Box>
  ),
};
