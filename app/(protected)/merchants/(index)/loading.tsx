import { CreateButton } from "atoms/ui/CreateButton";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { merchantPageMessages, merchantText } from "config/merchantText";
import { routePaths } from "config/paths";
import { ExpandableGroupCardListSkeleton } from "molecules/ui/ExpandableGroupCard/ExpandableGroupCardSkeleton";
import { ListSearchField } from "molecules/ui/ListSearchField/ListSearchField";
import {
  SettingsPageLayout,
  settingsPageActionButtonSx,
} from "templates/layout/SettingsPageLayout";

export default function MerchantsLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        action={
          // 已知的按钮与搜索框直接显示（加载中不能操作），只有列表用骨架。
          <CreateButton disabled size="small" sx={settingsPageActionButtonSx}>
            {merchantText.create}
          </CreateButton>
        }
        back={{
          href: routePaths.settings,
          label: merchantPageMessages.backToSettings,
        }}
        stickyHeader
        title={merchantPageMessages.title}
        toolbar={
          <ListSearchField
            ariaLabel={merchantText.searchAriaLabel}
            disabled
            placeholder={merchantText.searchPlaceholder}
            value=""
          />
        }
      >
        <ExpandableGroupCardListSkeleton count={6} />
      </SettingsPageLayout>
    </LoadingFade>
  );
}
