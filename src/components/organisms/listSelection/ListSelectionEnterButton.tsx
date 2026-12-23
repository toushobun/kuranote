"use client";

import Button from "@mui/material/Button";

import { SoftCard } from "atoms/ui/SoftCard";
import { listSelectionMessages as m } from "config/listSelectionMessages";
import { designTokens } from "theme/theme";

/** 搜索框右边的「选择」，点了进入多选（#1327，商家管理、分类管理）。 */
export function ListSelectionEnterButton({ onClick }: { onClick: () => void }) {
  return (
    <SoftCard
      sx={{
        borderRadius: `${designTokens.radius.full}px`,
        flexShrink: 0,
        p: 0,
      }}
    >
      <Button
        onClick={onClick}
        sx={{
          borderRadius: `${designTokens.radius.full}px`,
          fontSize: 16,
          fontWeight: 900,
          height: "100%",
          minHeight: 40,
          minWidth: 0,
          px: 2,
        }}
      >
        {m.enter}
      </Button>
    </SoftCard>
  );
}
