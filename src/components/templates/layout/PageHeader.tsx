import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { pageHeaderTitleSx } from "theme/pageHeaderSx";

type PageHeaderVariant = "default" | "compact";

type PageHeaderProps = {
  action?: ReactNode;
  leading?: ReactNode;
  subtitle?: ReactNode;
  title: ReactNode;
  variant?: PageHeaderVariant;
};

export function PageHeader({
  action,
  leading,
  subtitle,
  title,
  variant = "default",
}: PageHeaderProps) {
  if (variant === "compact") {
    return (
      <CompactPageHeader
        action={action}
        leading={leading}
        subtitle={subtitle}
        title={title}
      />
    );
  }

  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={2}
      sx={{ alignItems: { xs: "stretch", sm: "flex-start" } }}
    >
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: "flex-start", flex: 1, minWidth: 0 }}
      >
        {leading ? <Box sx={{ flexShrink: 0 }}>{leading}</Box> : null}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="h1"
            variant="h4"
            sx={{ color: "var(--user-theme-balance-text)", fontWeight: 800 }}
          >
            {title}
          </Typography>
          {subtitle ? (
            <Typography
              component="div"
              sx={{ color: "var(--user-theme-subtitle-text)", mt: 1.5 }}
            >
              {subtitle}
            </Typography>
          ) : null}
        </Box>
      </Stack>
      {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
    </Stack>
  );
}

/**
 * 「我的」及各管理页的顶栏：左右两侧放白色圆形按钮（返回 / 新增等），标题小字居中。
 * 两侧列等宽，标题始终在页面正中；标题太长时省略。
 */
function CompactPageHeader({
  action,
  leading,
  subtitle,
  title,
}: Omit<PageHeaderProps, "variant">) {
  return (
    <Box sx={compactHeaderSx}>
      <Box sx={{ display: "flex", justifyContent: "flex-start", minWidth: 0 }}>
        {leading}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h1" noWrap sx={pageHeaderTitleSx}>
          {title}
        </Typography>
        {subtitle ? (
          <Typography
            component="div"
            noWrap
            variant="body2"
            sx={{ color: "text.secondary", textAlign: "center" }}
          >
            {subtitle}
          </Typography>
        ) : null}
      </Box>
      <Box sx={{ display: "flex", justifyContent: "flex-end", minWidth: 0 }}>
        {action}
      </Box>
    </Box>
  );
}

const compactHeaderSx = {
  alignItems: "center",
  columnGap: 1,
  display: "grid",
  gridTemplateColumns: "minmax(40px, 1fr) minmax(0, auto) minmax(40px, 1fr)",
  minHeight: 48,
} as const;
