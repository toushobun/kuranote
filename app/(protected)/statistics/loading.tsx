import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

import { statisticsPageMessages } from "config/statisticsMessages";
import { SectionCard } from "molecules/ui/SectionCard";
import { statisticsTitleSx } from "organisms/statistics/statisticsStyles";
import {
  statisticsPageContentSpacing,
  statisticsPageContentSx,
} from "templates/statistics/statisticsPageLayout";
import { designTokens } from "theme/theme";

const cardSx = { borderRadius: `${designTokens.radius.xl}px` };

export default function StatisticsLoadingPage() {
  return (
    <LoadingFade>
      <Box role="status" aria-label="页面数据加载中" aria-busy="true">
        <Stack
          spacing={statisticsPageContentSpacing}
          sx={statisticsPageContentSx}
        >
          {/* 标题与月份切换 */}
          <Stack
            direction="row"
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Typography component="h1" sx={statisticsTitleSx}>
              {statisticsPageMessages.title}
            </Typography>
            <Skeleton
              variant="rounded"
              width={150}
              height={40}
              sx={{ borderRadius: `${designTokens.radius.full}px` }}
            />
          </Stack>

          {/* 支出 / 收入切换 */}
          <Skeleton
            variant="rounded"
            height={46}
            sx={{ borderRadius: `${designTokens.radius.full}px` }}
          />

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
