"use client";
import { SelectionSectionHeader } from "molecules/transactions/SelectionSectionHeader/SelectionSectionHeader";
import { Fragment, useLayoutEffect, useRef } from "react";
import RadioButtonCheckedRoundedIcon from "@mui/icons-material/RadioButtonCheckedRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { EmptyState } from "molecules/ui/EmptyState";
import { ThemedIllustration } from "molecules/ui/ThemedIllustration/ThemedIllustration";
import { entrySelectionRowSx as rowSx } from "organisms/transactions/transactionStepFlowStyles";
import { flowMessages as m } from "config/transactionStepFlowMessages";
import { accountColorTextSx } from "theme/accountColorTextSx";
import type { TransactionAccountOption } from "types/transactions";
import type { AccountStepProps } from "./AccountStep.types";

/** 「持有人：我、妻子」：成员持有人名按各自个性色显示，占位持有人保持默认色。 */
function AccountHolderNames({
  holders,
}: {
  holders: NonNullable<TransactionAccountOption["holders"]>;
}) {
  return (
    <>
      {m.holderLabel}
      {holders.length === 0
        ? m.holderUnassigned
        : holders.map((holder, index) => (
            <Fragment key={`${holder.display_name}-${index}`}>
              {index > 0 && m.holderSeparator}
              <Box
                component="span"
                sx={accountColorTextSx(holder.display_color) ?? undefined}
              >
                {holder.display_name}
              </Box>
            </Fragment>
          ))}
    </>
  );
}

/** 收支账户列表（#943）：任务 9 起在小票的账户选择抽屉里使用，标题由抽屉显示。 */
export function AccountStep(props: AccountStepProps) {
  const recommended = (props.recommendedAccountIds ?? []).flatMap((id) =>
    props.accounts.filter((account) => account.id === id),
  );
  const others = props.accounts.filter(
    (account) => !recommended.some((item) => item.id === account.id),
  );
  const selectRef = useRef(props.onSelect);
  useLayoutEffect(() => {
    selectRef.current = props.onSelect;
  });
  const addAccount = props.onAddAccount
    ? () =>
        props.onAddAccount?.(async (account) => {
          selectRef.current(account);
          return true;
        })
    : undefined;
  const accountList = (accounts: TransactionAccountOption[]) => (
    <List disablePadding>
      {accounts.map((account) => (
        <ListItemButton
          key={account.id}
          onClick={() => props.onSelect(account)}
          sx={[
            rowSx,
            props.selectedAccount?.id === account.id
              ? { bgcolor: "action.selected", borderColor: "primary.main" }
              : {},
          ]}
          role="radio"
          aria-checked={props.selectedAccount?.id === account.id}
          aria-label={`${account.name} ${account.currency}`}
        >
          <EntityAvatar
            kind="account"
            iconUrl={account.icon_url}
            toneKey={account.id}
            name={account.name}
            size={36}
          />
          <ListItemText
            primary={account.name}
            secondary={<AccountHolderNames holders={account.holders ?? []} />}
            slotProps={{
              primary: { sx: accountColorTextSx(account.color) ?? undefined },
            }}
          />
          <Typography variant="body2" color="textSecondary">
            {account.currency}
          </Typography>
          {props.selectedAccount?.id === account.id ? (
            <RadioButtonCheckedRoundedIcon color="primary" />
          ) : (
            <RadioButtonUncheckedRoundedIcon color="disabled" />
          )}
        </ListItemButton>
      ))}
    </List>
  );
  return props.accounts.length === 0 ? (
    <EmptyState
      title={m.noAccounts}
      illustration={
        <ThemedIllustration
          alt=""
          assetPath="/assets/kura-account-form/account_illustration"
          sx={{ width: 180, maxWidth: "100%" }}
        />
      }
      action={
        props.onAddAccount && (
          <Button variant="contained" onClick={addAccount}>
            {m.addAccount}
          </Button>
        )
      }
    />
  ) : (
    <Stack spacing={2} role="radiogroup" aria-label={m.accounts}>
      {recommended.length > 0 ? (
        <>
          <SelectionSectionHeader
            title={m.recommended}
            addLabel={m.addAccount}
            onAdd={addAccount}
          />
          {accountList(recommended)}
          {others.length > 0 && (
            <>
              <Typography sx={{ fontWeight: "bold" }}>
                {m.otherAccounts}
              </Typography>
              {accountList(others)}
            </>
          )}
        </>
      ) : (
        <>
          <SelectionSectionHeader
            title={m.allAccounts}
            addLabel={m.addAccount}
            onAdd={addAccount}
          />
          {accountList(props.accounts)}
        </>
      )}
    </Stack>
  );
}
