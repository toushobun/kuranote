"use client";

import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { translate } from "i18n/translate";
import { accountTypeOptions, type AccountType } from "internal/account";
import { SectionCard } from "molecules/ui/SectionCard";

type SuishoujiAccountTypeCardProps = {
  accounts: readonly { currency: string; key: string; name: string }[];
  onChange: (key: string, type: AccountType) => void;
  types: ReadonlyMap<string, AccountType>;
};

/** 随手记账户没有类型：按名称猜的类型逐个显示，导入前可以修改（#876）。 */
export function SuishoujiAccountTypeCard({
  accounts,
  onChange,
  types,
}: SuishoujiAccountTypeCardProps) {
  return (
    <SectionCard>
      <Stack spacing={1.5}>
        <Typography sx={{ fontWeight: 700 }}>
          {translate("dataImportExport.suishoujiImport.accounts.title")}
        </Typography>
        {accounts.map((account) => (
          <Stack
            key={account.key}
            direction="row"
            spacing={1}
            sx={{ alignItems: "center" }}
          >
            <EntityAvatar
              kind="account"
              name={account.name}
              size={32}
              toneKey={account.key}
            />
            <Stack sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                {account.name}
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {account.currency}
              </Typography>
            </Stack>
            <TextField
              select
              size="small"
              value={types.get(account.key) ?? "other"}
              onChange={(event) =>
                onChange(account.key, event.target.value as AccountType)
              }
              slotProps={{
                select: {
                  SelectDisplayProps: {
                    "aria-label": translate(
                      "dataImportExport.suishoujiImport.accounts.typeLabel",
                      { name: account.name },
                    ),
                  },
                },
              }}
              sx={{ flexShrink: 0, width: 120 }}
            >
              {accountTypeOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        ))}
      </Stack>
    </SectionCard>
  );
}
