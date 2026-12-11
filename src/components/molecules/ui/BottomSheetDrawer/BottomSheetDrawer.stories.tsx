import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { BottomSheetDrawer } from "./BottomSheetDrawer";

const meta = {
  title: "Molecules/UI/BottomSheetDrawer",
  component: BottomSheetDrawer,
  args: { open: true, onClose: () => {} },
} satisfies Meta<typeof BottomSheetDrawer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Draggable: Story = {
  name: "跟手拖动、回弹与关闭",
  render: function DraggableDrawer(args) {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button onClick={() => setOpen(true)}>打开抽屉</Button>
        <BottomSheetDrawer {...args} open={open} onClose={() => setOpen(false)}>
          <Stack sx={{ height: 420, p: 2, minHeight: 0 }}>
            <Box data-bottom-sheet-drag-header sx={{ py: 2 }}>
              <Typography variant="h6">拖动此处</Typography>
              <Typography color="textSecondary">
                向下拖动可关闭，距离不足会回弹。
              </Typography>
            </Box>
            <Box sx={{ flex: 1, overflowY: "auto" }}>
              <TextField fullWidth label="输入以打开键盘" size="small" />
              {Array.from({ length: 20 }, (_, index) => (
                <Typography key={index} sx={{ py: 1.5 }}>
                  滚动内容 {index + 1}
                </Typography>
              ))}
            </Box>
          </Stack>
        </BottomSheetDrawer>
      </>
    );
  },
};
