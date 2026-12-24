import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { SettingsTemplate } from "templates/settings/Settings";

// 「我的」菜单都是固定入口，加载中直接显示（可以点），只有当前账本名读到后再补上。
export default function SettingsLoadingPage() {
  return (
    <LoadingFade>
      <SettingsTemplate />
    </LoadingFade>
  );
}
