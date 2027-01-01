"use client";

import { useState } from "react";

import { CreateButton } from "atoms/ui/CreateButton";
import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import type { ApiTokensView } from "internal/apiToken/adapter/next/loadApiTokensView";
import { EmptyState } from "molecules/ui/EmptyState";
import { ApiTokenCreateDialog } from "organisms/settings/ApiTokenCreateDialog/ApiTokenCreateDialog";
import type { CreateApiTokenAction } from "organisms/settings/ApiTokenCreateDialog/useApiTokenCreateDialog";
import {
  ApiTokenList,
  type RevokeApiTokenAction,
} from "organisms/settings/ApiTokenList/ApiTokenList";
import {
  SettingsPageLayout,
  settingsPageActionButtonSx,
} from "templates/layout/SettingsPageLayout";

type SettingsApiTokensTemplateProps = {
  createAction: CreateApiTokenAction;
  revokeAction: RevokeApiTokenAction;
  view: ApiTokensView;
};

/** 「我的 → 个人主页 → API 令牌」（#1402）：生成、查看、作废给外部程序用的令牌。 */
export function SettingsApiTokensTemplate({
  createAction,
  revokeAction,
  view,
}: SettingsApiTokensTemplateProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const defaultLedgerId = view.currentLedgerId ?? view.ledgers[0]?.id ?? "";

  return (
    <SettingsPageLayout
      stickyHeader
      action={
        defaultLedgerId ? (
          <ApiTokenCreateButton onClick={() => setCreateOpen(true)} />
        ) : null
      }
      back={{
        href: routePaths.settingsProfile,
        label: translate("apiToken.backToProfile"),
      }}
      title={translate("apiToken.title")}
    >
      {view.tokens.length === 0 ? (
        <EmptyState title={translate("apiToken.empty")} />
      ) : (
        <ApiTokenList
          ledgers={view.ledgers}
          revokeAction={revokeAction}
          tokens={view.tokens}
        />
      )}
      {defaultLedgerId ? (
        <ApiTokenCreateDialog
          action={createAction}
          defaultLedgerId={defaultLedgerId}
          ledgers={view.ledgers}
          onClose={() => setCreateOpen(false)}
          open={createOpen}
        />
      ) : null}
    </SettingsPageLayout>
  );
}

/** API 令牌页右上角的「新增」；加载画面里也直接显示。 */
export function ApiTokenCreateButton({ onClick }: { onClick?: () => void }) {
  return (
    <CreateButton
      onClick={onClick}
      size="small"
      sx={settingsPageActionButtonSx}
    >
      {translate("apiToken.create")}
    </CreateButton>
  );
}
