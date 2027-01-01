"use client";

import { useState } from "react";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import { primaryActionButtonNoHoverBrightenSx } from "atoms/ui/PrimaryActionButton/primaryActionButtonSx";
import { designTokens } from "theme/theme";
import {
  applyAmountKeypadKey,
  confirmAmountKeypadState,
  createAmountKeypadState,
  getAmountKeypadExpressionText,
  getAmountKeypadPreviewValue,
  isDecimalAmountDisabled,
  type AmountKeypadKey,
  type AmountKeypadState,
} from "utils/transactionAmountInput";
import { transactionFormValidationMessages } from "utils/transactionMessages";

import { getCurrencySymbol } from "../TransactionForm/TransactionForm.utils";
import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

type TransactionAmountKeypadProps = {
  /** 允许确认负数（账户初始金额的信用卡欠款等），默认只接受非负金额。 */
  allowNegative?: boolean;
  currency?: string;
  confirmLabel?: string;
  onChange: (value: string) => void;
  onConfirm: (value: string) => void;
  value: string;
};

type InternalAmountKeypadState = AmountKeypadState & {
  externalValue: string;
};

const confirmButtonInsertIndex = 11;

const keypadKeys: AmountKeypadKey[] = [
  "7",
  "8",
  "9",
  "-",
  "4",
  "5",
  "6",
  "+",
  "1",
  "2",
  "3",
  ".",
  "0",
  "backspace",
];

const keyLabels: Record<AmountKeypadKey, string> = {
  "+": "+",
  "-": "-",
  ".": ".",
  "0": "0",
  "1": "1",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
  "6": "6",
  "7": "7",
  "8": "8",
  "9": "9",
  backspace: "⌫",
  get clear() {
    return translate("transactionUi.TransactionAmountKeypad.clear");
  },
};

const keyAriaLabels: Record<string, string | undefined> = translatedMessages({
  "+": "transactionUi.TransactionAmountKeypad.plus",
  "-": "transactionUi.TransactionAmountKeypad.minus",
  backspace: "transactionUi.TransactionAmountKeypad.backspace",
});

export function TransactionAmountKeypad({
  allowNegative = false,
  currency,
  confirmLabel = translate("transactionUi.TransactionAmountKeypad.confirm"),
  onChange,
  onConfirm,
  value,
}: TransactionAmountKeypadProps) {
  const [state, setState] = useState<InternalAmountKeypadState>(() =>
    withExternalValue(createAmountKeypadState(value), value),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const decimalDisabled = isDecimalAmountDisabled(currency);
  const inputOptions = { allowNegative, currency };
  const syncedState = getSyncedAmountKeypadState(state, value);
  const previewValue = getAmountKeypadPreviewValue(syncedState, inputOptions);
  const expressionText = getAmountKeypadExpressionText(syncedState);
  const currencySymbol = getCurrencySymbol(currency);

  function handleKeyClick(key: AmountKeypadKey) {
    const nextState = applyAmountKeypadKey(syncedState, key, inputOptions);
    const nextPreviewValue = getAmountKeypadPreviewValue(
      nextState,
      inputOptions,
    );
    setState(withExternalValue(nextState, value));
    setErrorMessage(null);

    if (nextPreviewValue !== previewValue) {
      onChange(nextPreviewValue);
    }
  }

  function handleConfirm() {
    const result = confirmAmountKeypadState(syncedState, inputOptions);
    setState(withExternalValue(result.state, value));

    if (!result.ok) {
      setErrorMessage(transactionFormValidationMessages.amountInvalid);
      return;
    }

    setErrorMessage(null);
    if (result.value !== previewValue) {
      onChange(result.value);
    }
    onConfirm(result.value);
  }

  function renderKeyButton(key: AmountKeypadKey) {
    const isOperator = key === "+" || key === "-";

    return (
      <Button
        key={key}
        aria-label={keyAriaLabels[key]}
        disabled={key === "." && decimalDisabled}
        fullWidth
        onClick={() => handleKeyClick(key)}
        type="button"
        variant="outlined"
        sx={{
          "@media (hover: hover)": {
            "&:hover": {
              bgcolor: "background.default",
              borderColor: isOperator
                ? "var(--user-theme-action-text)"
                : "divider",
            },
          },
          bgcolor: "background.paper",
          borderColor: "divider",
          borderRadius: `${designTokens.radius.md}px`,
          color: isOperator ? "var(--user-theme-action-text)" : "text.primary",
          fontSize: "1.25rem",
          fontWeight: 800,
          minHeight: 52,
          minWidth: 0,
          p: 0,
        }}
      >
        {keyLabels[key]}
      </Button>
    );
  }

  return (
    <Paper
      aria-label={translate("transactionUi.TransactionAmountKeypad.keypad")}
      variant="outlined"
      sx={{
        borderColor: "divider",
        borderRadius: `${designTokens.radius.xl}px`,
        boxShadow: 3,
        bgcolor: "background.paper",
        p: 2,
      }}
    >
      <Stack spacing={1.5}>
        <Stack spacing={0.75}>
          <Box
            data-bottom-sheet-drag-header
            sx={{ alignItems: "center", display: "flex", gap: 1 }}
          >
            <Typography
              aria-label={translate(
                "transactionUi.TransactionAmountKeypad.display",
              )}
              sx={{ flex: 1, fontSize: "1.75rem", fontWeight: 800 }}
            >
              {currencySymbol ? `${currencySymbol} ` : ""}
              {previewValue || "0"}
            </Typography>
            <Button
              onClick={() => handleKeyClick("clear")}
              size="small"
              type="button"
              variant="text"
              sx={{ color: "text.secondary", minWidth: 56 }}
            >
              {translate("transactionUi.TransactionAmountKeypad.clear")}
            </Button>
          </Box>
          {expressionText ? (
            <Typography color="textSecondary" variant="caption">
              {expressionText}
            </Typography>
          ) : null}
          {errorMessage ? (
            <Typography color="error" variant="caption">
              {errorMessage}
            </Typography>
          ) : null}
        </Stack>

        <Box
          sx={{
            display: "grid",
            gap: 1,
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          }}
        >
          {keypadKeys.slice(0, confirmButtonInsertIndex).map(renderKeyButton)}
          <PrimaryActionButton
            fullWidth
            onClick={handleConfirm}
            type="button"
            sx={{
              borderRadius: `${designTokens.radius.md}px`,
              fontWeight: 800,
              gridColumn: 4,
              gridRow: "3 / span 2",
              minHeight: 112,
              ...primaryActionButtonNoHoverBrightenSx,
            }}
          >
            {confirmLabel}
          </PrimaryActionButton>
          {keypadKeys.slice(confirmButtonInsertIndex).map(renderKeyButton)}
        </Box>
      </Stack>
    </Paper>
  );
}

function withExternalValue(
  state: AmountKeypadState,
  externalValue: string,
): InternalAmountKeypadState {
  return { ...state, externalValue };
}

function getSyncedAmountKeypadState(
  state: InternalAmountKeypadState,
  value: string,
) {
  const didValueChange = state.externalValue !== value;

  if (
    didValueChange &&
    value.trim().length === 0 &&
    (state.displayValue.trim().length > 0 || state.operator)
  ) {
    return withExternalValue(createAmountKeypadState(), value);
  }

  if (!didValueChange || state.operator || state.displayValue === value) {
    return withExternalValue(state, value);
  }

  return withExternalValue(createAmountKeypadState(value), value);
}
