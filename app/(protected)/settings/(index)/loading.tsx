import Box from "@mui/material/Box";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { SettingsTemplate } from "templates/settings/Settings";
import { translate } from "i18n/translate";
import { SettingsCachedFallback } from "templates/settings/SettingsCachedPage";

// 「我的」菜单都是固定入口，加载中直接显示（可以点），只有当前账本名读到后再补上。
// 有上次的个人卡片和账本名就先显示（#1171 本地缓存）。
export default function SettingsLoadingPage() {
  return (
    <SettingsCachedFallback staticProps={{}}>
      <LoadingFade>
        <Box
          role="status"
          aria-label={translate("appUi.indexLoading.loading")}
          aria-busy="true"
        >
          <SettingsTemplate />
        </Box>
      </LoadingFade>
    </SettingsCachedFallback>
  );
}
