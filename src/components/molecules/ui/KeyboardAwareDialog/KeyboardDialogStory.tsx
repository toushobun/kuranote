import { useState, type ComponentType } from "react";
import Button from "@mui/material/Button";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import type { KeyboardAwareDialogProps } from "./KeyboardAwareDialog";

export function KeyboardDialogStory({
  Component,
  args,
}: {
  Component: ComponentType<KeyboardAwareDialogProps>;
  args: KeyboardAwareDialogProps;
}) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button onClick={() => setOpen(true)}>打开弹窗</Button>
      <Component {...args} open={open} onClose={() => setOpen(false)}>
        <DialogTitle>编辑名称</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="名称" autoFocus />
        </DialogContent>
      </Component>
    </>
  );
}
