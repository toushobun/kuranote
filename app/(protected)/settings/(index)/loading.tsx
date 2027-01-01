import Box from "@mui/material/Box";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { SettingsTemplate } from "templates/settings/Settings";
import { translate } from "i18n/translate";

// 「我的」菜单都是固定入口，加载中直接显示（可以点），只有当前账本名读到后再补上。
export default function SettingsLoadingPage() {
  return (
    <LoadingFade>
      <Box
        role="status"
        aria-label={translate("appUi.indexLoading.loading")}
        aria-busy="true"
      >
        <SettingsTemplate />
      </Box>
    </LoadingFade>
  );
}
