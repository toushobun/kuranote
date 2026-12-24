import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";

import { merchantPageMessages, merchantText } from "config/merchantText";
import { routePaths } from "config/paths";
import { SectionCard } from "molecules/ui/SectionCard";
import { MerchantSaveButton } from "organisms/merchants/MerchantEditForm/MerchantEditForm";
import { MerchantMergeEntry } from "organisms/merchants/MerchantMergeSection/MerchantMergeSection";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { MerchantArchiveButton } from "templates/merchants/MerchantEdit";

// 按钮与「合并到其他商家」入口直接显示（读取完成前不能点），只有商家资料画成骨架。
export default function MerchantEditLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        action={
          <LoadingInert>
            <MerchantArchiveButton />
          </LoadingInert>
        }
        back={{
          href: routePaths.merchants,
          label: merchantPageMessages.backToMerchants,
        }}
        title={merchantText.edit}
      >
        <SectionCard role="status" sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
              <Skeleton
                sx={{ height: { xs: 84, sm: 96 }, width: { xs: 84, sm: 96 } }}
                variant="circular"
              />
              <Stack spacing={1} sx={{ flex: 1 }}>
                <Skeleton width="65%" />
                <Skeleton width="90%" />
              </Stack>
            </Stack>
            <Skeleton height={40} variant="rounded" />
            <Skeleton height={40} variant="rounded" />
            <Skeleton height={72} variant="rounded" />
            <LoadingInert>
              <MerchantSaveButton />
            </LoadingInert>
          </Stack>
        </SectionCard>
        <LoadingInert>
          <MerchantMergeEntry />
        </LoadingInert>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
