"use client";

import EastRoundedIcon from "@mui/icons-material/EastRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { translate } from "i18n/translate";
import type { SuishoujiTransferRow } from "internal/dataImport";
import { SectionCard } from "molecules/ui/SectionCard";
import { designTokens } from "theme/theme";
import { formatUnsignedCurrencyAmount } from "utils/transactions";

type SuishoujiCrossCurrencyTransferCardProps = {
  /** 「转账」表行号 → 按当天汇率算出的到账金额；查不到汇率时没有。 */
  amounts: ReadonlyMap<number, string>;
  rows: readonly SuishoujiTransferRow[];
};

/** 随手记跨币种转账只有转出金额：到账金额按转账当天的汇率算出后导入（#876）。 */
export function SuishoujiCrossCurrencyTransferCard({
  amounts,
  rows,
}: SuishoujiCrossCurrencyTransferCardProps) {
  return (
    <SectionCard>
      <Stack spacing={1.5}>
        <Typography sx={{ fontWeight: 700 }}>
          {translate(
            "dataImportExport.suishoujiImport.crossCurrencyTransfers.title",
            { count: String(rows.length) },
          )}
        </Typography>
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
                    {translate(
                      "dataImportExport.suishoujiImport.crossCurrencyTransfers.rowLabel",
                      { rowNumber: String(row.origin.rowNumber) },
                    )}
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
                <Stack direction="row" spacing={1}>
                  <Typography variant="body2" color="textSecondary">
                    {translate(
                      "dataImportExport.suishoujiImport.crossCurrencyTransfers.sourceAmount",
                      {
                        amount: formatUnsignedCurrencyAmount(
                          row.amount,
                          row.fromAccount.currency,
                        ),
                      },
                    )}
                  </Typography>
                  <Typography
                    variant="body2"
                    color={amount ? "textPrimary" : "error"}
                    sx={{ fontWeight: 700, ml: "auto", textAlign: "right" }}
                  >
                    {amount
                      ? translate(
                          "dataImportExport.suishoujiImport.crossCurrencyTransfers.targetAmount",
                          {
                            amount: formatUnsignedCurrencyAmount(
                              amount,
                              row.toAccount.currency,
                            ),
                          },
                        )
                      : translate(
                          "dataImportExport.suishoujiImport.crossCurrencyTransfers.rateMissing",
                        )}
                  </Typography>
                </Stack>
              </Stack>
            );
          })}
        </Box>
      </Stack>
    </SectionCard>
  );
}
