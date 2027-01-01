import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { translate } from "i18n/translate";

import { SearchIllustration } from "./SearchIllustration";

type SearchNoResultsProps = {
  /** 标题下方的操作，例如「新增商家」。 */
  action?: ReactNode;
};

/** 搜索没有结果时的共用画面：搜索无结果插画 +「无搜索结果」。 */
export function SearchNoResults({ action }: SearchNoResultsProps) {
  return (
    <Stack data-testid="search-no-results" spacing={1.2} sx={rootSx}>
      <SearchIllustration variant="empty" />
      <Typography sx={titleSx}>
        {translate("search.noResults.title")}
      </Typography>
      {action}
    </Stack>
  );
}

const rootSx = {
  alignItems: "center",
  py: 3,
  textAlign: "center",
};

const titleSx = {
  color: "text.secondary",
  fontWeight: 700,
};
