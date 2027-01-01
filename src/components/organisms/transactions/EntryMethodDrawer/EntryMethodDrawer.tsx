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
import { translate } from "i18n/translate";
import { transactionEntryMethods } from "@/constants/transactionEntryMethods";
import type { TransactionEntryMethod } from "types/transactions";
import { ReceiptPhotoFileInput } from "atoms/ui/ReceiptPhotoFileInput";

type EntryMethodDrawerProps = {
  currentMethod: TransactionEntryMethod;
  open: boolean;
  onClose: () => void;
  onMethodChange: (method: TransactionEntryMethod) => void;
  /** 「从拍照记账」选好照片后（#1420）；不传时这一项不可用。 */
  onPhotoSelect?: (file: File) => void;
};
export function EntryMethodDrawer({
  currentMethod,
  open,
  onClose,
  onMethodChange,
  onPhotoSelect,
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
        title={translate("transactionStepFlow.flow.methodTitle")}
        closeLabel={translate("transactionStepFlow.flow.closeDrawer")}
        onClose={onClose}
      />
      <Box sx={pickerDrawerBodyWithoutFooterSx}>
        <List>
          {transactionEntryMethods.map((method) =>
            method.id === "photo" ? (
              <ListItemButton
                key={method.id}
                component="label"
                disabled={!onPhotoSelect}
                sx={rowSx}
              >
                <ListItemText
                  primary={translate(
                    `transactionStepFlow.flow.methodLabels.${method.id}`,
                  )}
                />
                {!onPhotoSelect && (
                  <Chip
                    size="small"
                    label={translate("transactionStepFlow.flow.soon")}
                  />
                )}
                {onPhotoSelect && (
                  <ReceiptPhotoFileInput
                    onSelect={(file) => {
                      onClose();
                      onPhotoSelect(file);
                    }}
                  />
                )}
              </ListItemButton>
            ) : (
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
                <ListItemText
                  primary={translate(
                    `transactionStepFlow.flow.methodLabels.${method.id}`,
                  )}
                />
                {"disabled" in method && (
                  <Chip
                    size="small"
                    label={translate("transactionStepFlow.flow.soon")}
                  />
                )}
                {method.id === currentMethod && (
                  <CheckRoundedIcon color="primary" />
                )}
              </ListItemButton>
            ),
          )}
        </List>
      </Box>
    </BottomSheetDrawer>
  );
}
