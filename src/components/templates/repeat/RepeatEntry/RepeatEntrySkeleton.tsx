import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { routePaths } from "config/paths";
import { repeatEntryMessages as m } from "config/repeatEntryMessages";
import { defaultMerchantRepeatPeriod } from "internal/transaction";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { designTokens } from "theme/theme";

import { RepeatPatternListSkeleton, RepeatPeriodTabs } from "./RepeatEntry";

/** 再记一笔读取中：范围切换直接显示，商家与订单画成骨架。 */
export function RepeatEntrySkeleton() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        stickyHeader
        back={{ href: routePaths.dashboard, label: m.backToHome }}
        title={m.title}
      >
        <Stack spacing={1.5}>
          <Skeleton
            height={68}
            sx={{ borderRadius: `${designTokens.radius.md}px` }}
            variant="rounded"
          />
          <LoadingInert>
            <RepeatPeriodTabs value={defaultMerchantRepeatPeriod} />
          </LoadingInert>
          <RepeatPatternListSkeleton />
        </Stack>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
