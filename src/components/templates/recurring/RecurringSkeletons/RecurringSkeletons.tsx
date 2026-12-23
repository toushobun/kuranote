import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { routePaths } from "config/paths";
import { recurringMessages as m } from "config/recurringMessages";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { designTokens } from "theme/theme";

const rows = ["a", "b", "c", "d"];
const itemSx = { borderRadius: `${designTokens.radius.item}px` };

/** 定期记账列表读取中。 */
export function RecurringEntriesSkeleton() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        stickyHeader
        action={
          <Skeleton
            height={30}
            sx={{ borderRadius: `${designTokens.radius.full}px` }}
            variant="rounded"
            width={72}
          />
        }
        back={{ href: routePaths.dashboard, label: m.backToHome }}
        title={m.title}
      >
        <Stack role="status" spacing={1}>
          <Skeleton width={56} />
          <DataItemCardList>
            {rows.map((key) => (
              <Skeleton height={64} key={key} sx={itemSx} variant="rounded" />
            ))}
          </DataItemCardList>
        </Stack>
      </SettingsPageLayout>
    </LoadingFade>
  );
}

/** 定期记账新增 / 编辑页读取中。 */
export function RecurringEditorSkeleton({
  create = false,
}: {
  create?: boolean;
}) {
  return (
    <LoadingFade>
      <SettingsPageLayout
        back={{ href: routePaths.recurring, label: m.backToList }}
        title={create ? m.createTitle : m.editTitle}
      >
        <Stack role="status" spacing={2.5}>
          <Stack spacing={1}>
            <Skeleton height={68} sx={itemSx} variant="rounded" />
            <Skeleton height={2 * 52} sx={itemSx} variant="rounded" />
          </Stack>
          <Skeleton height={6 * 52} sx={itemSx} variant="rounded" />
          <Skeleton height={104} sx={itemSx} variant="rounded" />
        </Stack>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
