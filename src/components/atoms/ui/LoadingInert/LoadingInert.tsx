import Box from "@mui/material/Box";
import type { ReactNode } from "react";

/**
 * 加载画面里直接显示的真实按钮、切换、搜索框：样子与读取完成后一致，
 * 但读取完成前不能操作（inert），只有数据部分画成骨架。
 */
export function LoadingInert({ children }: { children: ReactNode }) {
  return (
    <Box data-loading-inert="" inert>
      {children}
    </Box>
  );
}
