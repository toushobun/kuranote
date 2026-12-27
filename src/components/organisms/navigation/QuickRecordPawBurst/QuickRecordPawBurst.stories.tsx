import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { KuraIcon } from "atoms/icons";

import { QuickRecordPawBurst } from "./QuickRecordPawBurst";

/** 点按钮再迸一次爪印。 */
function BurstDemo() {
  const [burstId, setBurstId] = useState<number | null>(1);
  return (
    <Box
      sx={{
        alignItems: "center",
        display: "flex",
        flexDirection: "column",
        gap: 2,
        pt: 8,
      }}
    >
      <Box sx={{ height: 56, position: "relative", width: 56 }}>
        <KuraIcon
          decorative
          name="quickRecord"
          size={84}
          sx={{
            bottom: 2,
            left: "50%",
            position: "absolute",
            transform: "translateX(-50%)",
          }}
        />
        {burstId === null ? null : (
          <QuickRecordPawBurst key={burstId} onDone={() => setBurstId(null)} />
        )}
      </Box>
      <Button onClick={() => setBurstId(Date.now())}>再来一次</Button>
    </Box>
  );
}

const meta = {
  title: "Organisms/Navigation/QuickRecordPawBurst",
  component: BurstDemo,
} satisfies Meta<typeof BurstDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "迸出爪印",
};
