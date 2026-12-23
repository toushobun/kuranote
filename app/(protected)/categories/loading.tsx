import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";

import { CreateButton } from "atoms/ui/CreateButton";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import {
  categoryCreateMessages,
  categoryPageMessages,
  categorySearchMessages,
} from "config/categoryMessages";
import { routePaths } from "config/paths";
import { transactionFlowLabels } from "config/transactionMessages";
import { FlowTypeTabs } from "molecules/transactions/FlowTypeTabs/FlowTypeTabs";
import { ExpandableGroupCardListSkeleton } from "molecules/ui/ExpandableGroupCard/ExpandableGroupCardSkeleton";
import { ListSearchField } from "molecules/ui/ListSearchField/ListSearchField";
import {
  SettingsPageLayout,
  settingsPageActionButtonSx,
} from "templates/layout/SettingsPageLayout";

const searchPlaceholder = categorySearchMessages.placeholder(
  transactionFlowLabels.expense,
);

export default function CategoriesLoadingPage() {
  return (
    <LoadingFade>
      <Box
        aria-busy="true"
        aria-label={categoryPageMessages.loading}
        role="status"
      >
        <SettingsPageLayout
          action={
            // 已知的按钮、切换与搜索框直接显示（加载中不能操作），只有列表用骨架。
            <CreateButton disabled size="small" sx={settingsPageActionButtonSx}>
              {categoryCreateMessages.title}
            </CreateButton>
          }
          back={{
            href: routePaths.settings,
            label: categoryPageMessages.backToSettings,
          }}
          stickyHeader
          title={categoryPageMessages.title}
          toolbar={
            <Stack spacing={{ xs: 2, sm: 2.5 }}>
              <FlowTypeTabs
                ariaLabel={categoryPageMessages.typeTabsLabel}
                disabled
                value="expense"
              />
              <ListSearchField
                ariaLabel={searchPlaceholder}
                disabled
                placeholder={searchPlaceholder}
                value=""
              />
            </Stack>
          }
        >
          <ExpandableGroupCardListSkeleton count={4} />
        </SettingsPageLayout>
      </Box>
    </LoadingFade>
  );
}
