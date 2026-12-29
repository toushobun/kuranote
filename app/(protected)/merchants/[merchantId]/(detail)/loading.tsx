import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

import { routePaths } from "config/paths";
import { SectionCard } from "molecules/ui/SectionCard";
import { MerchantDetailHeader } from "templates/merchants/MerchantDetail";
import { TransactionsSkeleton } from "templates/transactions/TransactionsSkeleton";
import {
  transactionPageContentSx,
  transactionPageFrameSx,
} from "templates/transactions/transactionsPageLayout";
import { designTokens } from "theme/theme";

// 返回按钮直接显示，只有商家资料、合计、图表与明细画成骨架。
export default function MerchantDetailLoading() {
  return (
    <LoadingFade>
      <Box
        aria-busy="true"
        aria-label="页面数据加载中"
        data-page-background="transactions"
        role="status"
        sx={transactionPageFrameSx}
      >
        <Stack spacing={2.2} sx={transactionPageContentSx}>
          <MerchantDetailHeader backHref={routePaths.merchants} />
          <SectionCard sx={cardSx}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Skeleton height={56} variant="circular" width={56} />
              <Stack spacing={0.5} sx={{ flex: 1 }}>
                <Skeleton height={30} width="55%" />
                <Skeleton height={22} width="25%" />
              </Stack>
            </Stack>
            <Skeleton height={24} sx={{ mt: 2.5 }} width="30%" />
            <Skeleton height={48} width="60%" />
            <Skeleton height={52} sx={{ mt: 2 }} variant="rounded" />
          </SectionCard>
          <SectionCard sx={cardSx}>
            <Skeleton height={28} width="35%" />
            <Skeleton height={172} sx={{ mt: 4 }} variant="rounded" />
          </SectionCard>
          <TransactionsSkeleton />
        </Stack>
      </Box>
    </LoadingFade>
  );
}

const cardSx = { borderRadius: `${designTokens.radius.xl}px` };
