"use client";

import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import LinkOffRoundedIcon from "@mui/icons-material/LinkOffRounded";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";
import WarningRoundedIcon from "@mui/icons-material/WarningRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import CircularProgress from "@mui/material/CircularProgress";
import { alpha } from "@mui/material/styles";
import { BottomSheetDialog } from "molecules/ui/BottomSheetDialog/BottomSheetDialog";
import DialogContent from "@mui/material/DialogContent";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useId } from "react";
import { routePaths } from "config/paths";
import { FailureFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import {
  SettingsEntryButton,
  SettingsEntryGroupCard,
} from "organisms/settings/SettingsEntryList/SettingsEntryList";
import { typographyStyles } from "theme/typographyTokens";
import type { LoadLedgerDeletionImpactAction } from "types/ledgers";
import {
  useLedgerDeletion,
  type DeleteLedgerAction,
} from "./useLedgerDeletion";

export function LedgerDeletion({
  ledger,
  action,
  loadImpact,
}: {
  ledger: { id: string; name: string; isCurrent: boolean };
  action: DeleteLedgerAction;
  loadImpact: LoadLedgerDeletionImpactAction;
}) {
  const flow = useLedgerDeletion({
    action,
    ledgerId: ledger.id,
    ledgerName: ledger.name,
    loadImpact,
  });
  const titleId = useId();
  const impact = flow.impact;
  const counts = impact
    ? [
        impact.itemCount > 0
          ? translate("ledgerDeletion.items", { count: impact.itemCount })
          : null,
        impact.accountCount > 0
          ? translate("ledgerDeletion.accounts", { count: impact.accountCount })
          : null,
        impact.merchantCount > 0
          ? translate("ledgerDeletion.merchants", {
              count: impact.merchantCount,
            })
          : null,
      ].filter((part) => part !== null)
    : [];
  const impactRows = [
    ...(counts.length
      ? [
          {
            icon: ReceiptLongRoundedIcon,
            text: translate("ledgerDeletion.counts", {
              parts: counts.join("、"),
            }),
          },
        ]
      : []),
    ...(impact?.memberNames.length
      ? [
          {
            icon: GroupOutlinedIcon,
            text: translate("ledgerDeletion.members", {
              namesCount: String(impact.memberNames.length),
              names: impact.memberNames
                .map(
                  (name) => name ?? translate("ledgerDeletion.unnamedMember"),
                )
                .join("、"),
            }),
          },
        ]
      : []),
    ...(impact?.placeholderNames.length
      ? [
          {
            icon: PersonOutlineRoundedIcon,
            text: translate("ledgerDeletion.placeholders", {
              namesCount: String(impact.placeholderNames.length),
              names: impact.placeholderNames.join("、"),
            }),
          },
        ]
      : []),
    ...(impact?.pendingInviteCount
      ? [
          {
            icon: LinkOffRoundedIcon,
            text: translate("ledgerDeletion.invitations"),
          },
        ]
      : []),
    {
      icon: WarningRoundedIcon,
      text: translate("ledgerDeletion.irreversible"),
    },
  ];
  return (
    <>
      <SettingsEntryGroupCard label={translate("ledgerDeletion.title")}>
        <SettingsEntryButton
          icon={DeleteOutlineRoundedIcon}
          isLast
          label={translate("ledgerDeletion.title")}
          onClick={flow.show}
          tone="danger"
        />
      </SettingsEntryGroupCard>
      <BottomSheetDialog
        open={flow.open}
        onClose={flow.close}
        aria-labelledby={titleId}
        fullWidth
        maxWidth="xs"
      >
        <DialogContent>
          {flow.step === 1 ? (
            <Stack spacing={2}>
              <Box
                sx={{
                  alignSelf: "center",
                  display: "flex",
                  p: 2,
                  borderRadius: "50%",
                  bgcolor: (theme) => alpha(theme.palette.error.main, 0.08),
                }}
              >
                <WarningRoundedIcon color="error" sx={{ fontSize: 40 }} />
              </Box>
              <Typography
                id={titleId}
                component="h2"
                variant="h6"
                sx={dialogTitleSx}
              >
                {translate("ledgerDeletion.impactTitle", { name: ledger.name })}
              </Typography>
              {flow.impactLoading ? (
                <Stack
                  role="status"
                  direction="row"
                  spacing={1.5}
                  sx={{ alignItems: "center", justifyContent: "center" }}
                >
                  <CircularProgress aria-hidden size={20} />
                  <Typography variant="body2" color="textSecondary">
                    {translate("ledgerDeletion.impactLoading")}
                  </Typography>
                </Stack>
              ) : flow.impactError ? (
                <Alert severity="error">{flow.impactError}</Alert>
              ) : (
                <Stack
                  component="ul"
                  spacing={1.5}
                  sx={{ p: 0, m: 0, listStyle: "none" }}
                >
                  {impactRows.map(({ icon: Icon, text }) => (
                    <Stack
                      component="li"
                      direction="row"
                      spacing={1.5}
                      key={text}
                      sx={{ alignItems: "flex-start" }}
                    >
                      <Icon sx={{ color: "text.secondary", flexShrink: 0 }} />
                      <Typography variant="body2">{text}</Typography>
                    </Stack>
                  ))}
                </Stack>
              )}
              <Alert
                severity="warning"
                icon={<LightbulbOutlinedIcon />}
                action={
                  <Button
                    component={Link}
                    href={
                      ledger.isCurrent
                        ? routePaths.settingsDataExport
                        : routePaths.ledgers
                    }
                    color="inherit"
                    size="small"
                  >
                    {translate("ledgerDeletion.export")}
                  </Button>
                }
              >
                {translate("ledgerDeletion.backup")}
                {!ledger.isCurrent && (
                  <Typography variant="body2">
                    {translate("ledgerDeletion.switchBeforeExport")}
                  </Typography>
                )}
              </Alert>
              <Button
                color="error"
                variant="contained"
                sx={{ minHeight: 48 }}
                onClick={flow.next}
                disabled={!impact}
                fullWidth
              >
                {translate("ledgerDeletion.continue")}
              </Button>
              <Button color="inherit" onClick={flow.close}>
                {translate("ledgerDeletion.cancel")}
              </Button>
            </Stack>
          ) : (
            <Stack
              component="form"
              action={flow.formAction}
              spacing={2}
              useFlexGap
              aria-busy={flow.pending}
            >
              <input type="hidden" name="ledgerId" value={ledger.id} />
              <Typography
                id={titleId}
                component="h2"
                variant="h6"
                sx={dialogTitleSx}
              >
                {translate("ledgerDeletion.confirmationTitle")}
              </Typography>
              <Typography sx={{ textAlign: "center" }}>
                {translate.rich("ledgerDeletion.confirmationDescription", {
                  name: ledger.name,
                  strong: (chunks) => (
                    <Box
                      component="strong"
                      sx={{ fontWeight: typographyStyles.cardTitle.fontWeight }}
                    >
                      {chunks}
                    </Box>
                  ),
                })}
              </Typography>
              <TextField
                autoFocus
                autoComplete="off"
                fullWidth
                name="confirmationName"
                label={translate("ledgerDeletion.nameLabel")}
                value={flow.name}
                onChange={(event) => flow.setName(event.target.value)}
                disabled={flow.pending}
                slotProps={{
                  input: {
                    endAdornment: flow.matched ? (
                      <CheckCircleRoundedIcon
                        color="success"
                        titleAccess={translate("ledgerDeletion.matched")}
                      />
                    ) : null,
                  },
                }}
              />
              <ActionButton
                type="submit"
                disabled={!flow.matched}
                pending={flow.pending}
                pendingLabel={translate("actionPending.remove")}
                color="error"
                variant="contained"
                sx={{ minHeight: 48 }}
                fullWidth
              >
                {translate("ledgerDeletion.permanentDelete")}
              </ActionButton>
              {flow.pending ? (
                <Typography
                  role="status"
                  variant="body2"
                  color="textSecondary"
                  sx={{ textAlign: "center" }}
                >
                  {translate("ledgerDeletion.pendingHint")}
                </Typography>
              ) : (
                <Button color="inherit" onClick={flow.back}>
                  {translate("ledgerDeletion.back")}
                </Button>
              )}
            </Stack>
          )}
        </DialogContent>
      </BottomSheetDialog>
      <FailureFeedbackDialog
        aboveModal
        open={Boolean(flow.error)}
        title={translate("ledgerDeletion.failure")}
        description={flow.error ?? null}
        onClose={flow.dismissError}
      />
    </>
  );
}

const dialogTitleSx = {
  ...typographyStyles.cardTitle,
  textAlign: "center",
} as const;
