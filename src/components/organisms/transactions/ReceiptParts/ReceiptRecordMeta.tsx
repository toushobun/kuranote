import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Fragment } from "react";

import { flowMessages as m } from "config/transactionStepFlowMessages";
import type { TransactionRecordMeta } from "internal/transaction";
import { formatRecordMetaTime } from "utils/transactions";

import { receiptSectionSx } from "./receiptStyles";

/**
 * 编辑页小票最下方的「记录 / 修改」（#712），像真小票末尾的担当与日时。
 * 单人账本不写名字；保存后没再改过时只有「记录」一行。
 */
export function ReceiptRecordMeta({ meta }: { meta: TransactionRecordMeta }) {
  const rows = [
    {
      label: m.recordMetaCreated,
      name: meta.createdByName,
      time: `${formatRecordMetaTime(meta.createdAt)}${
        meta.importSource ? m.recordMetaImported[meta.importSource] : ""
      }`,
    },
    ...(meta.updated
      ? [
          {
            label: m.recordMetaUpdated,
            name: meta.updated.byName,
            time: formatRecordMetaTime(meta.updated.at),
          },
        ]
      : []),
  ];
  const showNames = rows.some((row) => row.name !== null);
  return (
    <Box
      component="dl"
      aria-label={m.recordMetaLabel}
      sx={[
        receiptSectionSx,
        recordMetaSx,
        { gridTemplateColumns: showNames ? "auto auto 1fr" : "auto 1fr" },
      ]}
    >
      {rows.map((row) => (
        <Fragment key={row.label}>
          <Typography component="dt" variant="caption" sx={cellSx}>
            {row.label}
          </Typography>
          {showNames ? (
            <Typography component="dd" variant="caption" sx={cellSx}>
              {row.name}
            </Typography>
          ) : null}
          <Typography component="dd" variant="caption" sx={cellSx}>
            {row.time}
          </Typography>
        </Fragment>
      ))}
    </Box>
  );
}

const recordMetaSx = {
  columnGap: 1.5,
  display: "grid",
  m: 0,
  mt: 1.5,
  pt: 1.5,
};

const cellSx = {
  color: "text.secondary",
  fontWeight: 400,
  lineHeight: 1.8,
  m: 0,
  overflowWrap: "anywhere",
};
