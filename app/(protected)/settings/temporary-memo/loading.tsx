import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";

import { routePaths } from "config/paths";
import { temporaryMemoMessages as m } from "config/temporaryMemo";
import { SectionCard } from "molecules/ui/SectionCard";
import {
  TemporaryMemoSaveButton,
  TemporaryMemoUploadButton,
} from "organisms/settings/TemporaryMemo/TemporaryMemoPanel";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

// 按钮直接显示（读取完成前不能点），只有文字内容与文件列表画成骨架。
export default function SettingsTemporaryMemoLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        back={{ href: routePaths.settingsProfile, label: m.backToProfile }}
        title={m.title}
      >
        <Box role="status" aria-label={m.loading} aria-busy="true">
          <Stack spacing={1.25}>
            <SectionCard>
              <Stack spacing={1.5}>
                <Skeleton variant="rounded" height={160} />
                <LoadingInert>
                  <TemporaryMemoSaveButton />
                </LoadingInert>
              </Stack>
            </SectionCard>
            <SectionCard>
              <Stack spacing={1.5}>
                <Typography color="textSecondary" variant="body2">
                  {m.filesHint}
                </Typography>
                <LoadingInert>
                  <TemporaryMemoUploadButton />
                </LoadingInert>
                <Skeleton variant="text" width="70%" />
              </Stack>
            </SectionCard>
          </Stack>
        </Box>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
