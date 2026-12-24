"use client";

import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { DataItemCard } from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { apiTokenMessages as m } from "config/apiTokenMessages";
import type { ApiTokenSummary } from "internal/apiToken";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import type { ActionState } from "types/actions";
import {
  describeApiToken,
  describeApiTokenUsage,
  getApiTokenStatus,
} from "utils/apiTokenDisplay";

export type RevokeApiTokenAction = (tokenId: string) => Promise<ActionState>;

type ApiTokenListProps = {
  ledgers: readonly { id: string; name: string }[];
  revokeAction: RevokeApiTokenAction;
  tokens: readonly ApiTokenSummary[];
};

/** API 令牌列表：有效的令牌可以作废，已作废 / 已过期的置灰。 */
export function ApiTokenList({
  ledgers,
  revokeAction,
  tokens,
}: ApiTokenListProps) {
  const confirm = useConfirmDialog();
  const ledgerNames = new Map(
    ledgers.map((ledger) => [ledger.id, ledger.name]),
  );

  function revoke(token: ApiTokenSummary) {
    void confirm({
      action: async () => (await revokeAction(token.id)).error ?? null,
      cancelLabel: m.cancel,
      confirmLabel: m.revokeConfirm,
      title: m.revokeTitle(token.name),
      tone: "delete",
    });
  }

  return (
    <DataItemCardList>
      {tokens.map((token) => {
        const status = getApiTokenStatus(token);
        return (
          <DataItemCard
            aria-label={token.name}
            key={token.id}
            sx={status === "active" ? undefined : inactiveCardSx}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Stack sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={titleSx}>
                  {token.name}
                </Typography>
                <Typography noWrap sx={secondarySx}>
                  {describeApiToken(token, ledgerNames.get(token.ledgerId))}
                </Typography>
                <Typography noWrap sx={secondarySx}>
                  {describeApiTokenUsage(token)}
                </Typography>
              </Stack>
              {status === "active" ? (
                <Button
                  color="error"
                  onClick={() => revoke(token)}
                  size="small"
                  sx={{ flexShrink: 0 }}
                >
                  {m.revoke}
                </Button>
              ) : (
                <Typography sx={[secondarySx, { flexShrink: 0 }]}>
                  {status === "revoked" ? m.revoked : m.expired}
                </Typography>
              )}
            </Stack>
          </DataItemCard>
        );
      })}
    </DataItemCardList>
  );
}

const titleSx = { fontSize: 15, fontWeight: 800 } as const;
const secondarySx = { color: "text.secondary", fontSize: 12.5 } as const;
const inactiveCardSx = { opacity: 0.55 } as const;
