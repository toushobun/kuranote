import Skeleton from "@mui/material/Skeleton";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

import { merchantPageMessages } from "config/merchantText";
import { routePaths } from "config/paths";
import { SectionCard } from "molecules/ui/SectionCard";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { designTokens } from "theme/theme";

const skeletonGroups = ["a", "b", "c", "d", "e", "f"];

export default function MerchantsLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        action={
          <Skeleton
            height={30}
            sx={{ borderRadius: `${designTokens.radius.full}px` }}
            variant="rounded"
            width={104}
          />
        }
        back={{
          href: routePaths.settings,
          label: merchantPageMessages.backToSettings,
        }}
        stickyHeader
        title={merchantPageMessages.title}
        toolbar={
          <SectionCard
            sx={{ borderRadius: `${designTokens.radius.full}px`, p: 0.75 }}
          >
            <Skeleton
              height={32}
              sx={{ borderRadius: `${designTokens.radius.full}px` }}
              variant="rounded"
            />
          </SectionCard>
        }
      >
        <DataItemCardList>
          {skeletonGroups.map((key) => (
            <Skeleton
              height={60}
              key={key}
              sx={{ borderRadius: `${designTokens.radius.item}px` }}
              variant="rounded"
            />
          ))}
        </DataItemCardList>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
