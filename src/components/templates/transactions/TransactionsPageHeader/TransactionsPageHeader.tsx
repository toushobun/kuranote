import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Badge from "@mui/material/Badge";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { PageBackButton } from "atoms/ui/PageBackButton/PageBackButton";
import { translate } from "i18n/translate";
import { PageRefreshingStatus } from "lib/pageCache/PageRefreshing";

/** 明细页标题与搜索、筛选按钮；加载骨架里也直接显示，不画成骨架。 */
export function TransactionsPageHeader({
  filterPressed = false,
  hasActiveDisplaySettings = false,
  onFilter,
  onSearch,
  onSelect,
  returnTo,
}: {
  /** 加载中点了筛选、等页面出来再打开时，保持按下的样子。 */
  filterPressed?: boolean;
  hasActiveDisplaySettings?: boolean;
  onFilter?: () => void;
  onSearch?: () => void;
  /** 传入时显示「选择」，进入多选（#1327）。 */
  onSelect?: () => void;
  /** 从统计页点进来时的返回目标，有则标题左边显示返回按钮（#1337）。 */
  returnTo?: string;
}) {
  return (
    <Stack
      direction="row"
      sx={{ alignItems: "center", justifyContent: "space-between" }}
    >
      <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
        {returnTo ? (
          <PageBackButton
            aria-label={translate("transaction.page.backToStatistics")}
            href={returnTo}
          />
        ) : null}
        <Typography component="h1" sx={{ fontSize: 24, fontWeight: 900 }}>
          {translate("transaction.page.title")}
        </Typography>
        <PageRefreshingStatus />
      </Stack>

      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        {onSelect ? (
          <Button onClick={onSelect} sx={headerTextActionSx}>
            {translate("listSelection.enter")}
          </Button>
        ) : null}
        <IconButton
          aria-label={translate("transaction.page.searchLabel")}
          onClick={onSearch}
          sx={headerActionSx}
        >
          <SearchRoundedIcon />
        </IconButton>
        <IconButton
          aria-label={translate("transaction.page.filterLabel")}
          aria-pressed={filterPressed || undefined}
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

const headerTextActionSx = {
  fontSize: 16,
  fontWeight: 900,
  minWidth: 0,
  px: 1,
};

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
  "&:active, &[aria-pressed='true']": {
    bgcolor: "var(--user-theme-field-card-selected-bg)",
    transform: "translateY(1px)",
  },
};
