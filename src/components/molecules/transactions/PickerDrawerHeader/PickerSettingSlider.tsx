"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { translate } from "i18n/translate";

/**
 * 设置菜单里的数量滑杆：拖动时只更新显示的数字，松手才保存（onCommit），
 * 避免拖一下保存好几次。
 */
export function PickerSettingSlider({
  label,
  value,
  min,
  max,
  marks,
  pending,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  marks: { value: number; label: string }[];
  pending?: boolean;
  onCommit: (value: number) => void;
}) {
  const [dragging, setDragging] = useState<number | null>(null);
  const shown = dragging ?? value;

  return (
    <Box sx={{ px: 2.5, pt: 1, pb: 0.5 }}>
      <Stack
        direction="row"
        sx={{ alignItems: "baseline", justifyContent: "space-between" }}
      >
        <Typography
          variant="caption"
          color="textSecondary"
          sx={{ fontWeight: 700 }}
        >
          {label}
        </Typography>
        <Typography variant="body2" color="primary" sx={{ fontWeight: 700 }}>
          {translate("transactionStepFlow.pickerDrawer.countLabel", {
            count: String(shown),
          })}
        </Typography>
      </Stack>
      <Slider
        aria-busy={pending}
        aria-label={label}
        getAriaValueText={(count: number) =>
          translate("transactionStepFlow.pickerDrawer.countLabel", {
            count: String(count),
          })
        }
        value={shown}
        min={min}
        max={max}
        step={1}
        marks={marks}
        size="small"
        onChange={(_, next) => setDragging(next)}
        onChangeCommitted={(_, next) => {
          setDragging(null);
          if (next !== value) onCommit(next);
        }}
        sx={{ "& .MuiSlider-markLabel": { fontSize: "0.75rem" } }}
      />
    </Box>
  );
}
