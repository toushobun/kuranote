import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import type { ReactNode } from "react";

import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { accountFormMessages } from "config/accountMessages";
import { actionPendingMessages } from "config/actionPendingMessages";
import { routePaths } from "config/paths";
import { PageFormActions } from "molecules/ui/PageFormActions/PageFormActions";
import { SectionCard } from "molecules/ui/SectionCard";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

const accountTypeCount = 5;
const holderAvatarCount = 3;

type AccountFormPageSkeletonProps = {
  /** 页面右上角操作（编辑页的删除）：直接显示同一个按钮，读取完成前不能点。 */
  action?: ReactNode;
  loadingLabel: string;
  /** 底部提交按钮的文字（新增「保存账户」/ 编辑「保存修改」）。 */
  submitLabel: string;
  title: string;
};

/**
 * 新增 / 编辑账户页面的加载骨架，与页面同结构：基本信息 → 金额 → 持有人 → 底部按钮。
 * 按钮直接显示（读取完成前不能点），只有表单内容画成骨架。
 */
export function AccountFormPageSkeleton({
  action,
  loadingLabel,
  submitLabel,
  title,
}: AccountFormPageSkeletonProps) {
  return (
    <Box aria-busy="true" aria-label={loadingLabel} role="status">
      <SettingsPageLayout
        action={action ? <LoadingInert>{action}</LoadingInert> : undefined}
        back={{
          href: routePaths.accounts,
          label: accountFormMessages.backToAccounts,
        }}
        title={title}
      >
        <Stack spacing={2}>
          <LoadingSection>
            <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
              <Skeleton height={64} variant="rounded" width={64} />
              <Skeleton width="55%" />
            </Stack>
            <Skeleton height={56} variant="rounded" />
            <Stack direction="row" spacing={1}>
              <Skeleton height={40} sx={{ flex: 1 }} variant="rounded" />
              <Skeleton height={40} variant="rounded" width={96} />
            </Stack>
            <Skeleton width="75%" />
            <Box sx={typeGridSx}>
              {Array.from({ length: accountTypeCount }, (_, index) => (
                <Skeleton height={72} key={index} variant="rounded" />
              ))}
            </Box>
          </LoadingSection>

          <LoadingSection>
            <Stack direction="row" spacing={1.5}>
              <Skeleton height={56} variant="rounded" width="38%" />
              <Skeleton height={56} sx={{ flex: 1 }} variant="rounded" />
            </Stack>
          </LoadingSection>

          <LoadingSection>
            <Stack direction="row" spacing={1.5}>
              {Array.from({ length: holderAvatarCount }, (_, index) => (
                <Skeleton
                  height={56}
                  key={index}
                  variant="circular"
                  width={56}
                />
              ))}
            </Stack>
          </LoadingSection>

          <LoadingInert>
            <PageFormActions
              cancelHref={routePaths.accounts}
              cancelLabel={accountFormMessages.cancel}
              pendingLabel={actionPendingMessages.save}
              submitLabel={submitLabel}
            />
          </LoadingInert>
        </Stack>
      </SettingsPageLayout>
    </Box>
  );
}

function LoadingSection({ children }: { children: ReactNode }) {
  return (
    <SectionCard sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2}>
        <Skeleton sx={{ fontSize: 18 }} width={88} />
        {children}
      </Stack>
    </SectionCard>
  );
}

const typeGridSx = {
  display: "grid",
  gap: 1,
  gridTemplateColumns: `repeat(${accountTypeCount}, minmax(0, 1fr))`,
};
