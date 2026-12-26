"use client";

import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { SoftCard } from "atoms/ui/SoftCard";
import { receiptOcrLabMessages as messages } from "config/receiptOcrLabMessages";
import type { ReceiptOcrResult } from "lib/receiptOcr/receiptOcrEngine";

import { useReceiptOcrLab } from "./useReceiptOcrLab";

type ReceiptOcrLabProps = {
  /** 测试与 Storybook 用：替换真正的本地识别。 */
  recognize?: (file: Blob) => Promise<ReceiptOcrResult>;
};

function seconds(milliseconds: number) {
  return (milliseconds / 1000).toFixed(1);
}

function yen(amount: number) {
  return `¥${amount.toLocaleString("ja-JP")}`;
}

function ItemsView({ receiptItems }: Pick<ReceiptOcrResult, "receiptItems">) {
  const { items, tax, matchesTotal } = receiptItems;
  const rows =
    tax > 0 ? [...items, { name: messages.tax, amount: tax }] : items;
  return (
    <SoftCard sx={{ p: 2 }}>
      <Stack spacing={1}>
        <Typography variant="subtitle2">{messages.items}</Typography>
        {items.length === 0 && (
          <Typography color="textDisabled">{messages.noItems}</Typography>
        )}
        {rows.map((item, index) => (
          <Stack
            key={index}
            direction="row"
            spacing={2}
            sx={{ justifyContent: "space-between" }}
          >
            <Typography sx={{ minWidth: 0, wordBreak: "break-all" }}>
              {item.name}
            </Typography>
            <Typography sx={{ fontWeight: 600, flexShrink: 0 }}>
              {yen(item.amount)}
            </Typography>
          </Stack>
        ))}
        {items.length > 0 && !matchesTotal && (
          <Typography variant="caption" color="warning">
            {messages.itemsMismatch}
          </Typography>
        )}
      </Stack>
    </SoftCard>
  );
}

function ResultView({ result }: { result: ReceiptOcrResult }) {
  const { fields } = result;
  const rows: Array<[string, string | null]> = [
    [messages.total, fields.total === null ? null : yen(fields.total)],
    [messages.date, fields.date],
    [messages.time, fields.time],
    [messages.storeName, fields.storeName],
    [messages.registrationNumber, fields.registrationNumber],
    [messages.rotation, `${result.rotationDegrees}°`],
  ];
  return (
    <Stack spacing={2}>
      <SoftCard sx={{ p: 2 }}>
        <Stack spacing={1}>
          {rows.map(([label, value]) => (
            <Stack
              key={label}
              direction="row"
              spacing={2}
              sx={{ justifyContent: "space-between" }}
            >
              <Typography color="textSecondary">{label}</Typography>
              <Typography
                color={value === null ? "textDisabled" : "textPrimary"}
                sx={{
                  fontWeight: 600,
                  textAlign: "right",
                  wordBreak: "break-all",
                }}
              >
                {value ?? messages.notRecognized}
              </Typography>
            </Stack>
          ))}
          <Typography variant="caption" color="textSecondary">
            {messages.durations(
              seconds(result.durations.prepareMs),
              seconds(result.durations.recognizeMs),
            )}
          </Typography>
        </Stack>
      </SoftCard>
      <ItemsView receiptItems={result.receiptItems} />
      <Box
        component="img"
        src={result.previewUrl}
        alt={messages.previewAlt}
        sx={{ width: "100%", borderRadius: 2 }}
      />
      <SoftCard sx={{ p: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          {messages.rawText}
        </Typography>
        <Box
          component="pre"
          sx={{
            m: 0,
            whiteSpace: "pre-wrap",
            fontSize: "body2.fontSize",
            fontFamily: "inherit",
          }}
        >
          {result.text}
        </Box>
      </SoftCard>
    </Stack>
  );
}

/** 小票本地识别试验页：拍照 → 本地 OCR → 显示取出的字段与原文。 */
export function ReceiptOcrLab({ recognize }: ReceiptOcrLabProps) {
  const { state, handleFileChange } = useReceiptOcrLab(recognize);
  const recognizing = state.status === "recognizing";

  return (
    <Stack spacing={2} sx={{ p: 2 }}>
      <Typography variant="h5" component="h1">
        {messages.title}
      </Typography>
      <Typography variant="body2" color="textSecondary">
        {messages.modelNotice}
      </Typography>
      <ActionButton
        component="label"
        variant="contained"
        size="large"
        startIcon={<PhotoCameraOutlinedIcon />}
        pending={recognizing}
        pendingLabel={messages.recognizing}
      >
        {messages.pickPhoto}
        <input
          hidden
          type="file"
          accept="image/*"
          onChange={handleFileChange}
        />
      </ActionButton>
      {state.status === "failed" && (
        <Alert severity="error">{messages.failed(state.reason)}</Alert>
      )}
      {state.status === "done" && <ResultView result={state.result} />}
    </Stack>
  );
}
