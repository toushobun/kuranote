import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { ActivityTargetTypeFilterRow } from "templates/settings/ActivityLog/ActivityLog";

export default function SettingsActivityLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        stickyHeader
        back={{
          href: routePaths.settings,
          label: translate("activityLog.backToSettings"),
        }}
        title={translate("activityLog.title")}
        toolbar={
          <LoadingInert>
            <ActivityTargetTypeFilterRow value={null} />
          </LoadingInert>
        }
      >
        {/* 与页面一样：7 天内一组，默认展开最新一天。 */}
        <DataItemCard disablePadding>
          <Stack
            aria-busy="true"
            aria-label={translate("activityLog.loading")}
            divider={<Divider />}
            role="status"
          >
            <Stack
              direction="row"
              sx={{ alignItems: "center", height: 56, px: dataItemCardPadding }}
            >
              <Typography sx={{ flex: 1, fontSize: 16, fontWeight: 700 }}>
                {translate("activityLog.recentSection")}
              </Typography>
              <Skeleton variant="text" width={40} />
            </Stack>
            <Box sx={{ height: 44, pl: 3, pr: dataItemCardPadding }}>
              <Skeleton height={44} variant="text" width="30%" />
            </Box>
            {[0, 1, 2, 3].map((index) => (
              <Stack
                direction="row"
                key={index}
                spacing={1.5}
                sx={{ p: dataItemCardPadding }}
              >
                <Skeleton height={36} variant="circular" width={36} />
                <Stack sx={{ flex: 1 }}>
                  <Skeleton variant="text" width="55%" />
                  <Skeleton variant="text" width="40%" />
                </Stack>
              </Stack>
            ))}
          </Stack>
        </DataItemCard>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
