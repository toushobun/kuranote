"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ButtonBase from "@mui/material/ButtonBase";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { translate } from "i18n/translate";
import { MerchantDisplayNameDrawer } from "organisms/merchants/MerchantDisplayNameDrawer/MerchantDisplayNameDrawer";
import type { MerchantAliasDraftState } from "./useMerchantAliasDraft";

type MerchantDisplayNameFieldProps = {
  draft: MerchantAliasDraftState;
  merchantName: string;
  pending?: boolean;
};

/** 新增 / 编辑商家共用：显示名一行 + 别名抽屉，并把别名变更放进表单提交。 */
export function MerchantDisplayNameField({
  draft,
  merchantName,
  pending = false,
}: MerchantDisplayNameFieldProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSessionId, setDrawerSessionId] = useState(0);

  return (
    <>
      <input
        name="addedAliases"
        type="hidden"
        value={JSON.stringify(draft.addedAliases)}
      />
      <input
        name="archivedAliasIds"
        type="hidden"
        value={JSON.stringify(draft.archivedAliasIds)}
      />
      <input
        name="preferredAlias"
        type="hidden"
        value={draft.preferredAlias ?? ""}
      />
      <ButtonBase
        aria-label={translate("merchant.openDisplayName")}
        component="div"
        disabled={pending}
        onClick={() => {
          setDrawerSessionId((current) => current + 1);
          setDrawerOpen(true);
        }}
        role="button"
        tabIndex={0}
        sx={{ display: "block", textAlign: "left", width: "100%" }}
      >
        <TextField
          fullWidth
          label={translate("merchant.preferredTitle")}
          size="small"
          value={draft.preferredAlias ?? merchantName}
          slotProps={{
            input: {
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  <Typography color="textSecondary" variant="caption">
                    {translate("merchant.aliasCount", {
                      count: String(draft.aliases.length),
                    })}
                  </Typography>
                  <ChevronRightRoundedIcon
                    sx={{ color: "text.secondary", ml: 0.5 }}
                  />
                </InputAdornment>
              ),
            },
            htmlInput: { tabIndex: -1, "aria-hidden": true },
          }}
          sx={{ pointerEvents: "none" }}
        />
      </ButtonBase>
      <MerchantDisplayNameDrawer
        aliases={draft.aliases}
        merchantName={merchantName}
        open={drawerOpen}
        sessionId={drawerSessionId}
        onClose={() => setDrawerOpen(false)}
        onConfirm={(nextAliases, nextPreferredAliasId) => {
          draft.apply(nextAliases, nextPreferredAliasId);
          setDrawerOpen(false);
        }}
        preferredAliasId={draft.preferredAliasId}
      />
    </>
  );
}
