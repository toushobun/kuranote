import { routePaths } from "config/paths";
import { temporaryMemoMessages as m } from "config/temporaryMemo";
import type { TemporaryMemoView } from "internal/user";
import { TemporaryMemoPanel } from "organisms/settings/TemporaryMemo/TemporaryMemoPanel";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

type SettingsTemporaryMemoTemplateProps = {
  view: TemporaryMemoView;
};

export function SettingsTemporaryMemoTemplate({
  view,
}: SettingsTemporaryMemoTemplateProps) {
  return (
    <SettingsPageLayout
      back={{ href: routePaths.settingsProfile, label: m.backToProfile }}
      subtitle={m.subtitle}
      title={m.title}
    >
      <TemporaryMemoPanel initialView={view} />
    </SettingsPageLayout>
  );
}
