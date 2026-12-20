"use client";

import EastRoundedIcon from "@mui/icons-material/EastRounded";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { suishoujiImportMessages } from "config/dataImportExportMessages";
import type { SuishoujiTransferRow } from "internal/dataImport";
import { SectionCard } from "molecules/ui/SectionCard";
import { designTokens } from "theme/theme";
import { isValidPositiveMoneyText } from "utils/transactionAmountInput";
import { formatUnsignedCurrencyAmount } from "utils/transactions";

const m = suishoujiImportMessages.crossCurrencyTransfers;

type SuishoujiCrossCurrencyTransferCardProps = {
  /** 「转账」表行号 → 到账金额。 */
  amounts: ReadonlyMap<number, string>;
  disabled: boolean;
  onChange: (rowNumber: number, amount: string) => void;
  rows: readonly SuishoujiTransferRow[];
};

/** 随手记跨币种转账只有转出金额：到账金额按当天汇率预填，导入前可改（#876）。 */
export function SuishoujiCrossCurrencyTransferCard({
  amounts,
  disabled,
  onChange,
  rows,
}: SuishoujiCrossCurrencyTransferCardProps) {
  return (
    <SectionCard>
      <Stack spacing={1.5}>
        <Stack>
          <Typography sx={{ fontWeight: 700 }}>
            {m.title(rows.length)}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {m.hint}
          </Typography>
        </Stack>
        <Box
          component="ul"
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: `${designTokens.radius.item}px`,
            listStyle: "none",
            m: 0,
            px: 1.5,
            py: 0,
          }}
        >
          {rows.map((row, index) => {
            const amount = amounts.get(row.origin.rowNumber) ?? "";
            const invalid = !isValidPositiveMoneyText(amount, {
              currency: row.toAccount.currency,
            });
            return (
              <Stack
                component="li"
                key={row.origin.rowNumber}
                spacing={1}
                sx={{
                  borderTop: index > 0 ? 1 : 0,
                  borderColor: "divider",
                  py: 1.25,
                }}
              >
                <Stack direction="row" spacing={1}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {m.rowLabel(row.origin.rowNumber)}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    {row.dateText.slice(0, 10)}
                  </Typography>
                </Stack>
                <Stack
                  direction="row"
                  spacing={0.5}
                  sx={{ alignItems: "center", flexWrap: "wrap" }}
                >
                  <Typography variant="body2">
                    {row.fromAccount.name}
                  </Typography>
                  <EastRoundedIcon
                    sx={{ color: "text.secondary", fontSize: 16 }}
                  />
                  <Typography variant="body2">{row.toAccount.name}</Typography>
                </Stack>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: "flex-start" }}
                >
                  <Stack sx={{ flex: 1, minWidth: 0, pt: 0.5 }}>
                    <Typography variant="caption" color="textSecondary">
                      {m.sourceAmount}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {formatUnsignedCurrencyAmount(
                        row.amount,
                        row.fromAccount.currency,
                      )}
                    </Typography>
                  </Stack>
                  <TextField
                    disabled={disabled}
                    error={invalid}
                    helperText={
                      invalid
                        ? amount
                          ? m.invalidAmount
                          : m.rateMissing
                        : undefined
                    }
                    label={m.targetAmount}
                    onChange={(event) =>
                      onChange(row.origin.rowNumber, event.target.value.trim())
                    }
                    size="small"
                    slotProps={{
                      htmlInput: {
                        "aria-label": m.targetAmountLabel(row.origin.rowNumber),
                        inputMode: "decimal",
                      },
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            {row.toAccount.currency}
                          </InputAdornment>
                        ),
                      },
                    }}
                    sx={{ flexShrink: 0, width: 168 }}
                    value={amount}
                  />
                </Stack>
              </Stack>
            );
          })}
        </Box>
      </Stack>
    </SectionCard>
  );
}
