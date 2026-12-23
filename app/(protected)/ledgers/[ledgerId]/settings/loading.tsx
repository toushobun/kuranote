import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { ledgerSettingsPageMessages } from "config/ledgerMessages";
import { routePaths } from "config/paths";
import { SectionCard } from "molecules/ui/SectionCard";
import { SettingsEntryGroupSkeleton } from "organisms/settings/SettingsEntryList/SettingsEntryGroupSkeleton";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

// 与 LedgerSettings 结构一致：账本摘要卡、基础信息、记账功能、成员三组列表。
export default function LedgerSettingsLoadingPage() {
  return (
    <LoadingFade>
      <Box
        aria-busy="true"
        aria-label={ledgerSettingsPageMessages.loading}
        role="status"
      >
        <SettingsPageLayout
          back={{
            href: routePaths.ledgers,
            label: ledgerSettingsPageMessages.backToLedgers,
          }}
          title={ledgerSettingsPageMessages.title}
        >
          <Stack spacing={1.25}>
            <SectionCard>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                <Skeleton height={56} variant="circular" width={56} />
                <Stack spacing={0.5} sx={{ flex: 1 }}>
                  <Skeleton sx={{ fontSize: 20 }} width="42%" />
                  <Skeleton sx={{ fontSize: 14 }} width="30%" />
                </Stack>
              </Stack>
            </SectionCard>
            <SettingsEntryGroupSkeleton count={2} />
            <SettingsEntryGroupSkeleton count={2} />
            <SettingsEntryGroupSkeleton count={3} />
          </Stack>
        </SettingsPageLayout>
      </Box>
    </LoadingFade>
  );
}
