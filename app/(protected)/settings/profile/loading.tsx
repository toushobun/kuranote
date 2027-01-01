import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";

import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { SectionCard } from "molecules/ui/SectionCard";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { SettingsProfileEntryGroups } from "templates/settings/SettingsProfile";

// 入口列表直接显示（读取完成前不能点），只有头像、昵称、邮箱画成骨架。
export default function SettingsProfileLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        back={{
          href: routePaths.settings,
          label: translate("settings.profilePage.backToSettings"),
        }}
        title={translate("settings.profilePage.title")}
      >
        <Box
          role="status"
          aria-label={translate("settings.profilePage.loading")}
          aria-busy="true"
        >
          <Stack spacing={1.25}>
            <SectionCard>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                <Skeleton variant="circular" width={64} height={64} />
                <Stack spacing={0.75} sx={{ flex: 1 }}>
                  <Skeleton variant="text" width="40%" height={28} />
                  <Skeleton variant="text" width="60%" />
                </Stack>
              </Stack>
            </SectionCard>
            <LoadingInert>
              <Stack spacing={1.25}>
                <SettingsProfileEntryGroups />
              </Stack>
            </LoadingInert>
          </Stack>
        </Box>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
