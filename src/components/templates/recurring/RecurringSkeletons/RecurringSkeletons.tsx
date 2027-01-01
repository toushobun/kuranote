import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { RecurringCreateButton } from "templates/recurring/RecurringEntries/RecurringEntries";
import { RecurringEditorActions } from "templates/recurring/RecurringEntryEditor/RecurringScheduleForm";
import { designTokens } from "theme/theme";

const rows = ["a", "b", "c", "d"];
const itemSx = { borderRadius: `${designTokens.radius.item}px` };

/** 定期记账列表读取中：「新增」直接显示，只有列表画成骨架。 */
export function RecurringEntriesSkeleton() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        stickyHeader
        action={<RecurringCreateButton />}
        back={{
          href: routePaths.dashboard,
          label: translate("recurring.backToHome"),
        }}
        title={translate("recurring.title")}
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

/** 定期记账新增 / 编辑页读取中：底部保存 / 删除直接显示（读取完成前不能点）。 */
export function RecurringEditorSkeleton({
  create = false,
}: {
  create?: boolean;
}) {
  return (
    <LoadingFade>
      <SettingsPageLayout
        back={{
          href: routePaths.recurring,
          label: translate("recurring.backToList"),
        }}
        title={
          create
            ? translate("recurring.createTitle")
            : translate("recurring.editTitle")
        }
      >
        <Stack role="status" spacing={2.5}>
          <Stack spacing={1}>
            <Skeleton height={68} sx={itemSx} variant="rounded" />
            <Skeleton height={2 * 52} sx={itemSx} variant="rounded" />
          </Stack>
          <Skeleton height={6 * 52} sx={itemSx} variant="rounded" />
          <Skeleton height={104} sx={itemSx} variant="rounded" />
          <LoadingInert>
            <RecurringEditorActions showDelete={!create} />
          </LoadingInert>
        </Stack>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
