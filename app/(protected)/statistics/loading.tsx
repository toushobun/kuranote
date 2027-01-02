import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";

import { SectionCard } from "molecules/ui/SectionCard";
import {
  StatisticsLoadingFlowTabs,
  StatisticsPageHeader,
} from "templates/statistics/Statistics";
import {
  statisticsPageContentSpacing,
  statisticsPageContentSx,
} from "templates/statistics/statisticsPageLayout";
import { designTokens } from "theme/theme";
import { translate } from "i18n/translate";
import { StatisticsCachedFallback } from "templates/statistics/StatisticsCachedPage";

const cardSx = { borderRadius: `${designTokens.radius.xl}px` };

// 有上次的统计数据就先显示它（#1171 本地缓存），没有才显示骨架。
export default function StatisticsLoadingPage() {
  return (
    <StatisticsCachedFallback staticProps={{}}>
      <StatisticsLoadingSkeleton />
    </StatisticsCachedFallback>
  );
}

function StatisticsLoadingSkeleton() {
  return (
    <LoadingFade>
      <Box
        role="status"
        aria-label={translate("appUi.statisticsLoading.loading")}
        aria-busy="true"
      >
        <Stack
          spacing={statisticsPageContentSpacing}
          sx={statisticsPageContentSx}
        >
          {/* 标题、月份切换箭头与支出 / 收入切换直接显示（读取完成前不能点） */}
          <LoadingInert>
            <StatisticsPageHeader />
          </LoadingInert>
          <StatisticsLoadingFlowTabs />

          {/* 本月概览 */}
          <SectionCard sx={cardSx}>
            <Skeleton width={72} sx={{ fontSize: 17 }} />
            <Skeleton width="55%" sx={{ fontSize: 34 }} />
            <Skeleton width={96} sx={{ fontSize: 13 }} />
            <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} sx={{ flex: 1, fontSize: 30 }} />
              ))}
            </Stack>
          </SectionCard>

          {/* 每日趋势 */}
          <SectionCard sx={cardSx}>
            <Skeleton width="40%" sx={{ fontSize: 17, mb: 2 }} />
            <Skeleton
              variant="rounded"
              height={168}
              sx={{ borderRadius: `${designTokens.radius.md}px` }}
            />
          </SectionCard>

          {/* 分类占比 */}
          <SectionCard sx={cardSx}>
            <Skeleton width="30%" sx={{ fontSize: 17, mb: 2 }} />
            <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
              <Skeleton variant="circular" width={150} height={150} />
              <Stack spacing={1} sx={{ flex: 1 }}>
                {[0, 1, 2, 3].map((index) => (
                  <Skeleton key={index} sx={{ fontSize: 14 }} />
                ))}
              </Stack>
            </Stack>
          </SectionCard>
        </Stack>
      </Box>
    </LoadingFade>
  );
}
