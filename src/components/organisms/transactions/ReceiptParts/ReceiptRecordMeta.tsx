import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Fragment } from "react";

import { translate } from "i18n/translate";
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
      label: translate("transactionStepFlow.flow.recordMetaCreated"),
      name: meta.createdByName,
      time: `${formatRecordMetaTime(meta.createdAt)}${
        meta.importSource
          ? translate(
              `transactionStepFlow.flow.recordMetaImported.${meta.importSource}`,
            )
          : ""
      }`,
    },
    ...(meta.updated
      ? [
          {
            label: translate("transactionStepFlow.flow.recordMetaUpdated"),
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
      aria-label={translate("transactionStepFlow.flow.recordMetaLabel")}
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
