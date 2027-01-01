import { CreateButton } from "atoms/ui/CreateButton";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { translate } from "i18n/translate";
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
          // 已知的按钮与搜索框直接显示（读取完成前不能操作），只有列表用骨架。
          <LoadingInert>
            <CreateButton size="small" sx={settingsPageActionButtonSx}>
              {translate("merchant.create")}
            </CreateButton>
          </LoadingInert>
        }
        back={{
          href: routePaths.settings,
          label: translate("merchant.page.backToSettings"),
        }}
        stickyHeader
        title={translate("merchant.page.title")}
        toolbar={
          <LoadingInert>
            <ListSearchField
              ariaLabel={translate("merchant.searchAriaLabel")}
              placeholder={translate("merchant.searchPlaceholder")}
              value=""
            />
          </LoadingInert>
        }
      >
        <ExpandableGroupCardListSkeleton count={6} />
      </SettingsPageLayout>
    </LoadingFade>
  );
}
