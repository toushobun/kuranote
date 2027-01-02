import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Fragment, type ReactNode } from "react";

import { AiBadge } from "atoms/ui/AiBadge/AiBadge";
import { translate } from "i18n/translate";
import type { TransactionRecordMeta } from "internal/transaction";
import { formatRecordMetaTime } from "utils/transactions";

import { receiptSectionSx } from "./receiptStyles";

/**
 * 编辑页小票最下方的「记录 / 修改」（#712），像真小票末尾的担当与日时。
 * 单人账本不写名字；保存后没再改过时只有「记录」一行。
 * 经 API 令牌（成员的 AI）记下 / 修改的，名字后加「AI」小标（单人账本跟在时间后）。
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
      viaApiToken: meta.createdViaApiToken,
    },
    ...(meta.updated
      ? [
          {
            label: translate("transactionStepFlow.flow.recordMetaUpdated"),
            name: meta.updated.byName,
            time: formatRecordMetaTime(meta.updated.at),
            viaApiToken: meta.updated.viaApiToken,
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
              {withAiBadge(row.name, row.viaApiToken && row.name !== null)}
            </Typography>
          ) : null}
          <Typography component="dd" variant="caption" sx={cellSx}>
            {withAiBadge(row.time, row.viaApiToken && row.name === null)}
          </Typography>
        </Fragment>
      ))}
    </Box>
  );
}

function withAiBadge(text: ReactNode, show: boolean) {
  return show ? (
    <>
      {text}
      <AiBadge />
    </>
  ) : (
    text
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
