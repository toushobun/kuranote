import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";

import { CreateButton } from "atoms/ui/CreateButton";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { transactionFlowLabels } from "config/transactionMessages";
import { FlowTypeTabs } from "molecules/transactions/FlowTypeTabs/FlowTypeTabs";
import { ExpandableGroupCardListSkeleton } from "molecules/ui/ExpandableGroupCard/ExpandableGroupCardSkeleton";
import { ListSearchField } from "molecules/ui/ListSearchField/ListSearchField";
import {
  SettingsPageLayout,
  settingsPageActionButtonSx,
} from "templates/layout/SettingsPageLayout";

const searchPlaceholder = translate("category.search.placeholder", {
  typeLabel: transactionFlowLabels.expense,
});

export default function CategoriesLoadingPage() {
  return (
    <LoadingFade>
      <Box
        aria-busy="true"
        aria-label={translate("category.page.loading")}
        role="status"
      >
        <SettingsPageLayout
          action={
            // 已知的按钮、切换与搜索框直接显示（读取完成前不能操作），只有列表用骨架。
            <LoadingInert>
              <CreateButton size="small" sx={settingsPageActionButtonSx}>
                {translate("category.create.title")}
              </CreateButton>
            </LoadingInert>
          }
          back={{
            href: routePaths.settings,
            label: translate("category.page.backToSettings"),
          }}
          stickyHeader
          title={translate("category.page.title")}
          toolbar={
            <LoadingInert>
              <Stack spacing={{ xs: 2, sm: 2.5 }}>
                <FlowTypeTabs
                  ariaLabel={translate("category.page.typeTabsLabel")}
                  value="expense"
                />
                <ListSearchField
                  ariaLabel={searchPlaceholder}
                  placeholder={searchPlaceholder}
                  value=""
                />
              </Stack>
            </LoadingInert>
          }
        >
          <ExpandableGroupCardListSkeleton count={4} />
        </SettingsPageLayout>
      </Box>
    </LoadingFade>
  );
}
