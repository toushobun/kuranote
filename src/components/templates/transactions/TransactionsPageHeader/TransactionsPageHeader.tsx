import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Badge from "@mui/material/Badge";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { transactionPageMessages } from "config/transactionMessages";

/** 明细页标题与搜索、筛选按钮；加载骨架里也直接显示，不画成骨架。 */
export function TransactionsPageHeader({
  hasActiveDisplaySettings = false,
  onFilter,
  onSearch,
}: {
  hasActiveDisplaySettings?: boolean;
  onFilter?: () => void;
  onSearch?: () => void;
}) {
  return (
    <Stack
      direction="row"
      sx={{ alignItems: "center", justifyContent: "space-between" }}
    >
      <Typography component="h1" sx={{ fontSize: 24, fontWeight: 900 }}>
        {transactionPageMessages.title}
      </Typography>

      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <IconButton
          aria-label={transactionPageMessages.searchLabel}
          onClick={onSearch}
          sx={headerActionSx}
        >
          <SearchRoundedIcon />
        </IconButton>
        <IconButton
          aria-label={transactionPageMessages.filterLabel}
          onClick={onFilter}
          sx={headerActionSx}
        >
          <Badge
            color="warning"
            invisible={!hasActiveDisplaySettings}
            overlap="circular"
            variant="dot"
          >
            <FilterAltOutlinedIcon />
          </Badge>
        </IconButton>
      </Stack>
    </Stack>
  );
}

const headerActionSx = {
  "@media (hover: hover)": {
    "&:hover": {
      bgcolor: "var(--user-theme-badge-bg)",
    },
  },
  color: "text.primary",
  height: 40,
  p: 0,
  transition: "background-color 120ms ease, transform 120ms ease",
  width: 40,
  "&:active": {
    bgcolor: "var(--user-theme-field-card-selected-bg)",
    transform: "translateY(1px)",
  },
};
