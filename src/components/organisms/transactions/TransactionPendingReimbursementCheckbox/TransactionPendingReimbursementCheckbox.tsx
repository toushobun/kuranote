import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import { translate } from "i18n/translate";

type TransactionPendingReimbursementCheckboxProps = {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

export function TransactionPendingReimbursementCheckbox({
  checked,
  disabled = false,
  onChange,
}: TransactionPendingReimbursementCheckboxProps) {
  return (
    <Stack component="section" spacing={0.25} sx={containerSx}>
      <FormControlLabel
        control={
          <Checkbox
            checked={checked}
            disabled={disabled}
            onChange={(event) => {
              if (!disabled) onChange(event.target.checked);
            }}
          />
        }
        label={translate(
          "transactionUi.TransactionPendingReimbursementCheckbox.label",
        )}
        sx={labelSx}
      />
    </Stack>
  );
}

const containerSx = {
  borderTop: 1,
  borderColor: "divider",
  mt: 1.5,
  pt: 1.25,
};

const labelSx = {
  m: 0,
  "& .MuiFormControlLabel-label": { fontWeight: 800 },
};
