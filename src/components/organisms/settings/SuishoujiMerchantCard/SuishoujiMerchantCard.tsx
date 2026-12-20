"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useId, useState } from "react";

import { suishoujiImportMessages } from "config/dataImportExportMessages";
import type { SuishoujiRowOrigin } from "internal/dataImport";
import { SectionCard } from "molecules/ui/SectionCard";
import { designTokens } from "theme/theme";
import { formatUnsignedCurrencyAmount } from "utils/transactions";

const m = suishoujiImportMessages.merchant;
const previewRowCount = 5;

export type SuishoujiNoMerchantRow = {
  account: { currency: string };
  amount: string;
  dateText: string;
  note: string;
  origin: SuishoujiRowOrigin;
};

type SuishoujiMerchantCardProps = {
  candidateCount: number;
  columnCount: number;
  mode: "import" | "fix";
  noMerchantRows: readonly SuishoujiNoMerchantRow[];
  noteCount: number;
  onAdjust: () => void;
  onModeChange: (mode: "import" | "fix") => void;
  /** 写法相近的商家（#1238）；没有相近的组时不显示。 */
  similar?: { groupCount: number; mergedCount: number; onAdjust: () => void };
};

function CountRow({
  action,
  count,
  label,
}: {
  action?: { label: string; onClick: () => void };
  count: number;
  label: string;
}) {
  return (
    <Stack direction="row" sx={{ alignItems: "center", minHeight: 40 }}>
      <Typography variant="body2" sx={{ flex: 1 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        {m.count(count)}
      </Typography>
      {action ? (
        <Button
          size="small"
          endIcon={<ChevronRightRoundedIcon />}
          onClick={action.onClick}
          aria-label={`${label}：${action.label}`}
        >
          {action.label}
        </Button>
      ) : null}
    </Stack>
  );
}

/** 随手记导入的「商家」卡：三类计数，以及没有商家的记录怎么处理（#1144）。 */
export function SuishoujiMerchantCard({
  candidateCount,
  columnCount,
  mode,
  noMerchantRows,
  noteCount,
  onAdjust,
  onModeChange,
  similar,
}: SuishoujiMerchantCardProps) {
  const titleId = useId();
  const [showAll, setShowAll] = useState(false);
  const noMerchantCount = noMerchantRows.length;
  const visibleRows = showAll
    ? noMerchantRows
    : noMerchantRows.slice(0, previewRowCount);

  return (
    <SectionCard>
      <Stack spacing={1}>
        <Typography sx={{ fontWeight: 700 }}>{m.title}</Typography>
        <Box>
          <CountRow label={m.columnCount} count={columnCount} />
          <CountRow
            label={m.noteCount}
            count={noteCount}
            action={
              noteCount + candidateCount > 0
                ? { label: m.adjust, onClick: onAdjust }
                : undefined
            }
          />
          <CountRow label={m.noneCount} count={noMerchantCount} />
          {candidateCount > 0 ? (
            <Typography variant="caption" color="textSecondary">
              {m.candidateHint(candidateCount)}
            </Typography>
          ) : null}
        </Box>
        {similar && similar.groupCount > 0 ? (
          <>
            <Divider />
            <Stack direction="row" sx={{ alignItems: "center", minHeight: 40 }}>
              <Stack sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2">{m.similarTitle}</Typography>
                <Typography variant="caption" color="textSecondary">
                  {m.similarStatus(
                    similar.mergedCount,
                    similar.groupCount - similar.mergedCount,
                  )}
                </Typography>
              </Stack>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {m.similarCount(similar.groupCount)}
              </Typography>
              <Button
                size="small"
                endIcon={<ChevronRightRoundedIcon />}
                onClick={similar.onAdjust}
                aria-label={`${m.similarTitle}：${m.adjust}`}
              >
                {m.adjust}
              </Button>
            </Stack>
          </>
        ) : null}
        {noMerchantCount > 0 ? (
          <>
            <Divider />
            <Typography id={titleId} variant="body2" sx={{ fontWeight: 700 }}>
              {m.noMerchantTitle(noMerchantCount)}
            </Typography>
            <RadioGroup
              aria-labelledby={titleId}
              value={mode}
              onChange={(event) =>
                onModeChange(event.target.value as "import" | "fix")
              }
            >
              <FormControlLabel
                value="import"
                control={<Radio />}
                label={m.importAsNone}
              />
              <FormControlLabel
                value="fix"
                control={<Radio />}
                label={m.fixInFile}
              />
            </RadioGroup>
            {mode === "fix" ? (
              <Stack spacing={1}>
                <Typography variant="body2" color="textSecondary">
                  {m.fixHint}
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
                  {visibleRows.map((row, index) => (
                    <Stack
                      component="li"
                      key={`${row.origin.sheet}-${row.origin.rowNumber}`}
                      direction="row"
                      spacing={1}
                      sx={{
                        borderTop: index > 0 ? 1 : 0,
                        borderColor: "divider",
                        py: 1,
                      }}
                    >
                      <Stack sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {m.rowLabel(row.origin.sheet, row.origin.rowNumber)}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="textSecondary"
                          sx={{ overflowWrap: "anywhere" }}
                        >
                          {row.dateText.slice(0, 10)} ·{" "}
                          {row.note || m.emptyNote}
                        </Typography>
                      </Stack>
                      <Typography variant="body2">
                        {formatUnsignedCurrencyAmount(
                          row.amount,
                          row.account.currency,
                        )}
                      </Typography>
                    </Stack>
                  ))}
                </Box>
                {!showAll && noMerchantCount > previewRowCount ? (
                  <Button size="small" onClick={() => setShowAll(true)}>
                    {m.showAll(noMerchantCount)}
                  </Button>
                ) : null}
              </Stack>
            ) : null}
          </>
        ) : null}
      </Stack>
    </SectionCard>
  );
}
