import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { DataItemCard } from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { accountPageMessages } from "config/accountMessages";
import { routePaths } from "config/paths";
import {
  AccountCreateButton,
  AccountTypeFilterRow,
} from "templates/accounts/Accounts";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

const accountLoadingRows = 4;

export default function AccountsLoadingPage() {
  return (
    <LoadingFade>
      <Box
        aria-busy="true"
        aria-label={accountPageMessages.loading}
        role="status"
      >
        <SettingsPageLayout
          stickyHeader
          action={<AccountCreateButton />}
          back={{
            href: routePaths.settings,
            label: accountPageMessages.backToSettings,
          }}
          title={accountPageMessages.title}
        >
          <Stack spacing={1.35}>
            <DataItemCard>
              <Stack spacing={1.5}>
                <Stack spacing={0.5}>
                  <Skeleton sx={{ fontSize: 14 }} width="24%" />
                  <Skeleton sx={{ fontSize: 30 }} width="58%" />
                </Stack>
                <Skeleton />
                <Stack direction="row" spacing={2}>
                  <Skeleton height={38} variant="rounded" width="42%" />
                  <Skeleton height={38} variant="rounded" width="42%" />
                </Stack>
              </Stack>
            </DataItemCard>

            <LoadingInert>
              <AccountTypeFilterRow value="all" />
            </LoadingInert>

            <DataItemCardList>
              {Array.from({ length: accountLoadingRows }, (_, index) => (
                <DataItemCard key={index}>
                  <Stack
                    direction="row"
                    spacing={1.25}
                    sx={{ alignItems: "center" }}
                  >
                    <Skeleton height={38} variant="rounded" width={38} />
                    <Stack spacing={0.5} sx={{ flex: 1 }}>
                      <Skeleton sx={{ fontSize: 17 }} width="62%" />
                      <Skeleton sx={{ fontSize: 14 }} width="48%" />
                    </Stack>
                    <Stack spacing={0.5} sx={{ alignItems: "flex-end" }}>
                      <Skeleton sx={{ fontSize: 17 }} width={82} />
                      <Skeleton height={24} variant="rounded" width={54} />
                    </Stack>
                  </Stack>
                </DataItemCard>
              ))}
            </DataItemCardList>
          </Stack>
        </SettingsPageLayout>
      </Box>
    </LoadingFade>
  );
}
