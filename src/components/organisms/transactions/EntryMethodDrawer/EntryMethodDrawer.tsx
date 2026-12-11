"use client";
import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import { BottomSheetDrawer } from "molecules/ui/BottomSheetDrawer/BottomSheetDrawer";
import { PickerDrawerHeader } from "molecules/transactions/PickerDrawerHeader/PickerDrawerHeader";
import { pickerDrawerBodyWithoutFooterSx } from "molecules/transactions/PickerDrawerHeader/pickerDrawerStyles";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import { designTokens } from "theme/theme";
import { entrySelectionRowSx as rowSx } from "organisms/transactions/transactionStepFlowStyles";
import { flowMessages as m } from "config/transactionStepFlowMessages";
import type { TransactionEntryMethod } from "types/transactions";

type EntryMethodDrawerProps = {
  currentMethod: TransactionEntryMethod;
  open: boolean;
  onClose: () => void;
  onMethodChange: (method: TransactionEntryMethod) => void;
};
export function EntryMethodDrawer({
  currentMethod,
  open,
  onClose,
  onMethodChange,
}: EntryMethodDrawerProps) {
  const { navigate } = useBackLayer(open, onClose);
  return (
    <BottomSheetDrawer
      sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            borderRadius: `${designTokens.radius.lg}px ${designTokens.radius.lg}px 0 0`,
            maxWidth: 560,
            mx: "auto",
          },
        },
      }}
    >
      <PickerDrawerHeader
        title={m.methodTitle}
        closeLabel={m.closeDrawer}
        onClose={onClose}
      />
      <Box sx={pickerDrawerBodyWithoutFooterSx}>
        <List>
          {m.methods.map((method) => (
            <ListItemButton
              key={method.id}
              disabled={"disabled" in method && method.disabled}
              onClick={() => {
                if (
                  method.id !== currentMethod &&
                  (method.id === "merchant" || method.id === "transfer")
                ) {
                  void navigate(() => {
                    onClose();
                    onMethodChange(method.id);
                  });
                } else {
                  onClose();
                }
              }}
              sx={rowSx}
            >
              <ListItemText primary={method.label} />
              {"disabled" in method && <Chip size="small" label={m.soon} />}
              {method.id === currentMethod && (
                <CheckRoundedIcon color="primary" />
              )}
            </ListItemButton>
          ))}
        </List>
      </Box>
    </BottomSheetDrawer>
  );
}
