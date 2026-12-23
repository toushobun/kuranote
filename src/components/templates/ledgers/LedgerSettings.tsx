"use client";

import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CurrencyYenRoundedIcon from "@mui/icons-material/CurrencyYenRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import PaletteRoundedIcon from "@mui/icons-material/PaletteRounded";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import {
  createElement,
  startTransition,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type ElementType,
  type ReactNode,
} from "react";

import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import { actionPendingMessages } from "config/actionPendingMessages";
import { ledgerSettingsPageMessages } from "config/ledgerMessages";
import { routePaths } from "config/paths";
import { LedgerMemberAvatar } from "molecules/ledgers/LedgerMemberAvatar/LedgerMemberAvatar";
import { LedgerSpecialStatusBadges } from "molecules/ledgers/LedgerSpecialStatusBadges/LedgerSpecialStatusBadges";
import {
  FailureFeedbackDialog,
  SuccessFeedbackDialog,
} from "molecules/ui/OperationFeedbackDialogs";
import { SectionCard } from "molecules/ui/SectionCard";
import {
  BackLayerScope,
  useSelectBackLayer,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import { AccountFormDialogShell } from "organisms/accounts/AccountFormDialogShell/AccountFormDialogShell";
import {
  LedgerBasicInfoDialog,
  type LedgerBasicInfoField,
} from "organisms/ledgers/LedgerBasicInfoDialog/LedgerBasicInfoDialog";
import { LedgerDeletion } from "organisms/ledgers/LedgerDeletion/LedgerDeletion";
import type { DeleteLedgerAction } from "organisms/ledgers/LedgerDeletion/useLedgerDeletion";
import { LedgerInviteEntry } from "organisms/ledgers/LedgerInviteEntry/LedgerInviteEntry";
import { getLedgerIcon } from "organisms/ledgers/ledgerIcon/ledgerIcon";
import {
  bottomNavigationLayout,
  stackedFeedbackBottomOffset,
} from "organisms/navigation/bottomNavigationLayout";
import {
  SettingsEntryButton,
  SettingsEntryGroupCard,
  SettingsSwitchEntry,
  SettingsValueEntry,
} from "organisms/settings/SettingsEntryList/SettingsEntryList";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import { useClearQueryParam } from "templates/useClearQueryParam";
import { designTokens } from "theme/theme";
import { themeColorTokens, type ThemeColorKey } from "theme/themeColorTokens";
import { typographyStyles } from "theme/typographyTokens";
import {
  ledgerCurrencyOptions,
  ledgerMemberColorOptions,
  ledgerRoleLabels,
  ledgerRoleOptions,
  type LedgerInviteStateAction,
  type LedgerPlaceholderMemberActions,
  type LedgerSettingsMember,
  type LedgerSettingsView,
  type LoadLedgerDeletionImpactAction,
} from "types/ledgers";

import {
  useLedgerSettingsSave,
  type LedgerSettingsSaveAction,
  type LedgerSettingsValues,
} from "./useLedgerSettingsSave";

type SettingsAction = LedgerSettingsSaveAction;

type LedgerFeatureField =
  | "multiAccountPaymentEnabled"
  | "transactionItemSpecialStatusEnabled";

function useSettingsForm({
  fields,
  action,
  onSaved,
  onClose,
}: {
  fields: Record<string, string>;
  action: SettingsAction;
  onSaved: () => void;
  onClose: () => void;
}) {
  const formId = useId();
  const [baseline, setBaseline] = useState(() => Object.values(fields));
  const [pending, setPending] = useState(false);
  const [completion, setCompletion] = useState<{ success: boolean } | null>(
    null,
  );
  const guard = useUnsavedChangesGuard({
    isDirty: Object.values(fields).some(
      (value, index) => value !== baseline[index],
    ),
    saveFormId: formId,
    layer: 0,
    onClose,
  });

  const finishSave = useEffectEvent((success: boolean) => {
    void guard.completeSave(success, formId).then((handled) => {
      if (success && !handled) onSaved();
    });
  });
  useEffect(() => {
    if (!completion) return;
    // 等 Next 提交同页刷新与新基线，再执行确认框记录的导航。
    finishSave(completion.success);
  }, [completion]);

  async function submit(data: FormData) {
    if (pending) return;
    const submitted = Object.keys(fields).map((field) =>
      String(data.get(field) ?? fields[field]),
    );
    setPending(true);
    try {
      const result = await guard.runInPlaceAction(() => action(data));
      startTransition(() => {
        if (result?.success) setBaseline(submitted);
        setCompletion({ success: Boolean(result?.success) });
        setPending(false);
      });
    } catch (error) {
      void guard.completeSave(false, formId);
      setPending(false);
      throw error;
    }
  }

  return { formId, guard, pending, submit };
}

export type LedgerSettingsSaveResult = "updated";

type ErrorFeedback = {
  id: string;
  message: string;
};

type LedgerSettingsTemplateProps = LedgerSettingsView & {
  deleteLedgerAction?: DeleteLedgerAction;
  loadDeletionImpactAction?: LoadLedgerDeletionImpactAction;
  errorKey?: string | null;
  errorMessage: string | null;
  inviteAction: LedgerInviteStateAction;
  inviteToken?: string | null;
  /** 账本在账本管理列表中的位置，用于取与列表一致的账本图标。 */
  iconIndex?: number;
  /** 只有 owner/admin 会传入；其他成员只读占位摘要。 */
  placeholderMemberActions?: LedgerPlaceholderMemberActions | null;
  saveResult?: LedgerSettingsSaveResult | null;
  updateLedgerSettingsAction: SettingsAction;
};

export function LedgerSettingsTemplate(props: LedgerSettingsTemplateProps) {
  return (
    <BackLayerScope level={0}>
      <LedgerSettingsContent {...props} />
    </BackLayerScope>
  );
}

function LedgerSettingsContent({
  canEditLedger,
  deleteLedgerAction,
  iconIndex = 0,
  loadDeletionImpactAction,
  currentUser,
  errorKey = null,
  errorMessage,
  inviteAction,
  inviteToken = null,
  ledger,
  members,
  placeholderMemberActions = null,
  placeholderMembers,
  saveResult = null,
  updateLedgerSettingsAction,
}: LedgerSettingsTemplateProps) {
  const [errorFeedbacks, setErrorFeedbacks] = useState<ErrorFeedback[]>([]);
  const [isSaveSuccessOpen, setIsSaveSuccessOpen] = useState(
    saveResult !== null,
  );
  const [previousSaveResult, setPreviousSaveResult] = useState(saveResult);
  const [selectedMember, setSelectedMember] =
    useState<LedgerSettingsMember | null>(null);
  const [editingField, setEditingField] = useState<LedgerBasicInfoField | null>(
    null,
  );
  const settings = useLedgerSettingsSave({
    action: updateLedgerSettingsAction,
    ledger,
  });
  const confirm = useConfirmDialog();
  const [confirmingFeature, setConfirmingFeature] = useState<Partial<
    Pick<LedgerSettingsValues, LedgerFeatureField>
  > | null>(null);
  const featureValues = { ...settings.values, ...confirmingFeature };
  const enqueuedErrorKeysRef = useRef(new Set<string>());
  const errorFeedbackIdRef = useRef(0);
  const clearResultParam = useClearQueryParam("result");
  const LedgerIcon = getLedgerIcon(ledger.name, iconIndex);
  const hasRowsAfterMembers = canEditLedger || placeholderMembers.length > 0;

  useEffect(() => {
    if (errorMessage === null || errorKey === null) return;
    if (enqueuedErrorKeysRef.current.has(errorKey)) return;
    enqueuedErrorKeysRef.current.add(errorKey);

    errorFeedbackIdRef.current += 1;
    const id = `${errorKey}-${errorFeedbackIdRef.current}`;

    setErrorFeedbacks((feedbacks) => [
      ...feedbacks,
      { id, message: errorMessage },
    ]);
  }, [errorMessage, errorKey]);

  if (saveResult !== previousSaveResult) {
    setPreviousSaveResult(saveResult);

    if (saveResult !== null) {
      setIsSaveSuccessOpen(true);
    }
  }

  function closeErrorFeedback(id: string) {
    setErrorFeedbacks((feedbacks) =>
      feedbacks.filter((feedback) => feedback.id !== id),
    );
  }

  function closeSaveSuccessDialog() {
    setIsSaveSuccessOpen(false);

    if (saveResult !== null) clearResultParam();
  }

  async function toggleFeature(field: LedgerFeatureField, checked: boolean) {
    if (confirmingFeature) return;
    // 弹窗期间开关先停在新位置，取消后拨回。
    setConfirmingFeature({ [field]: checked });
    const copy =
      ledgerSettingsPageMessages.featureConfirm[field][
        checked ? "enable" : "disable"
      ];
    const confirmed = await confirm({
      confirmLabel: checked
        ? ledgerSettingsPageMessages.enable
        : ledgerSettingsPageMessages.disable,
      description: copy.description,
      title: copy.title,
    });
    setConfirmingFeature(null);
    if (confirmed) void settings.save({ [field]: checked }, field);
  }

  async function saveBasicInfo(field: LedgerBasicInfoField, value: string) {
    const saved = await settings.save({ [field]: value });
    if (saved) setIsSaveSuccessOpen(true);
    return saved;
  }

  return (
    <SettingsPageLayout
      back={{
        href: routePaths.ledgers,
        label: ledgerSettingsPageMessages.backToLedgers,
      }}
      title={ledgerSettingsPageMessages.title}
    >
      <Stack spacing={1.25} sx={pageSx}>
        <SectionCard
          component="section"
          aria-label={settings.values.ledgerName}
        >
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Box sx={summaryIconSx}>{createElement(LedgerIcon)}</Box>
            <Stack spacing={0.4} sx={{ flex: 1, minWidth: 0 }}>
              <Typography component="h2" noWrap sx={summaryNameSx}>
                {settings.values.ledgerName}
              </Typography>
              <Typography color="textSecondary" variant="body2">
                {ledgerSettingsPageMessages.summary(
                  members.length,
                  settings.values.baseCurrency,
                )}
              </Typography>
            </Stack>
            {ledger.isCurrent ? (
              <Chip
                label={ledgerSettingsPageMessages.current}
                size="small"
                sx={currentChipSx}
              />
            ) : null}
          </Stack>
        </SectionCard>

        <SettingsEntryGroupCard label={ledgerSettingsPageMessages.basicInfo}>
          {basicInfoFields.map(({ field, icon }, index) => {
            const label = ledgerSettingsPageMessages[field];
            const value =
              field === "baseCurrency"
                ? getCurrencyLabel(settings.values.baseCurrency)
                : settings.values.ledgerName;
            const isLast = index === basicInfoFields.length - 1;

            return canEditLedger ? (
              <SettingsEntryButton
                icon={icon}
                isLast={isLast}
                key={field}
                label={label}
                onClick={() => setEditingField(field)}
                trailing={value}
              />
            ) : (
              <SettingsValueEntry
                icon={icon}
                isLast={isLast}
                key={field}
                label={label}
                value={value}
              />
            );
          })}
        </SettingsEntryGroupCard>

        <SettingsEntryGroupCard
          label={ledgerSettingsPageMessages.features}
          showLabel
        >
          <SettingsSwitchEntry
            checked={featureValues.transactionItemSpecialStatusEnabled}
            description={ledgerSettingsPageMessages.specialStatusDescription}
            disabled={
              !canEditLedger ||
              settings.pendingField === "multiAccountPaymentEnabled"
            }
            icon={ReceiptLongOutlinedIcon}
            isLast={false}
            label={ledgerSettingsPageMessages.specialStatus}
            onChange={(checked) =>
              void toggleFeature("transactionItemSpecialStatusEnabled", checked)
            }
            pending={
              settings.pendingField === "transactionItemSpecialStatusEnabled"
            }
          >
            {featureValues.transactionItemSpecialStatusEnabled ? (
              <LedgerSpecialStatusBadges />
            ) : null}
          </SettingsSwitchEntry>
          <SettingsSwitchEntry
            checked={featureValues.multiAccountPaymentEnabled}
            disabled={
              !canEditLedger ||
              settings.pendingField === "transactionItemSpecialStatusEnabled"
            }
            icon={PaymentsOutlinedIcon}
            isLast
            label={ledgerSettingsPageMessages.multiAccountPayment}
            onChange={(checked) =>
              void toggleFeature("multiAccountPaymentEnabled", checked)
            }
            pending={settings.pendingField === "multiAccountPaymentEnabled"}
          />
        </SettingsEntryGroupCard>

        <SettingsEntryGroupCard
          label={ledgerSettingsPageMessages.members}
          showLabel
        >
          {members.map((member, index) => (
            <SettingsEntryButton
              isLast={!hasRowsAfterMembers && index === members.length - 1}
              key={member.userId}
              label={member.displayName}
              leading={
                <LedgerMemberAvatar
                  avatarUrl={member.avatarUrl}
                  displayColor={member.displayColor}
                />
              }
              onClick={() => setSelectedMember(member)}
              trailing={ledgerRoleLabels[member.role]}
              trailingTone="secondary"
            />
          ))}
          <LedgerInviteEntry
            action={inviteAction}
            canInvite={canEditLedger}
            ledgerId={ledger.id}
            ledgerName={ledger.name}
            placeholderMemberActions={placeholderMemberActions}
            placeholderMembers={placeholderMembers}
            token={inviteToken}
          />
        </SettingsEntryGroupCard>

        {ledger.currentUserRole === "owner" &&
        deleteLedgerAction &&
        loadDeletionImpactAction ? (
          <LedgerDeletion
            ledger={ledger}
            action={deleteLedgerAction}
            loadImpact={loadDeletionImpactAction}
          />
        ) : null}
      </Stack>

      {editingField ? (
        <LedgerBasicInfoDialog
          field={editingField}
          initialValue={settings.values[editingField]}
          key={editingField}
          onClose={() => setEditingField(null)}
          onSubmit={(value) => saveBasicInfo(editingField, value)}
        />
      ) : null}

      <MemberSettingsDialog
        canManageMembers={canEditLedger}
        currentUserId={currentUser.userId}
        ledger={ledger}
        member={selectedMember}
        onSaved={() => setIsSaveSuccessOpen(true)}
        onClose={() => setSelectedMember(null)}
        updateLedgerSettingsAction={updateLedgerSettingsAction}
      />

      {errorFeedbacks.map((feedback, index) => (
        <FailureFeedbackDialog
          aboveModal
          bottomOffset={stackedFeedbackBottomOffset(index)}
          description={feedback.message}
          key={feedback.id}
          onClose={() => closeErrorFeedback(feedback.id)}
          open
          title={ledgerSettingsPageMessages.saveFailed}
        />
      ))}
      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        description={ledgerSettingsPageMessages.saved}
        onClose={closeSaveSuccessDialog}
        open={isSaveSuccessOpen}
        title="保存成功"
      />
    </SettingsPageLayout>
  );
}

const basicInfoFields = [
  { field: "ledgerName", icon: EditOutlinedIcon },
  { field: "baseCurrency", icon: CurrencyYenRoundedIcon },
] as const satisfies readonly {
  field: LedgerBasicInfoField;
  icon: ElementType<SvgIconProps>;
}[];

function getCurrencyLabel(currency: string) {
  return (
    ledgerCurrencyOptions.find((option) => option.value === currency)?.label ??
    currency
  );
}

function SettingsField({
  children,
  icon,
  label,
}: {
  children: ReactNode;
  icon: ReactNode;
  label: string;
}) {
  return (
    <Stack direction="row" spacing={1.4} sx={{ alignItems: "center" }}>
      <IconBox>{icon}</IconBox>
      <Stack spacing={0.65} sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="label" sx={fieldLabelSx}>
          {label}
        </Typography>
        {children}
      </Stack>
    </Stack>
  );
}

function IconBox({ children }: { children: ReactNode }) {
  return <Box sx={iconBoxSx}>{children}</Box>;
}

function SettingsDivider() {
  return <Box aria-hidden="true" sx={dividerSx} />;
}

function HelperText({ children }: { children: ReactNode }) {
  return (
    <Stack direction="row" spacing={0.65} sx={helperTextSx}>
      <Box sx={helperIconSx}>
        <InfoOutlinedIcon />
      </Box>
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        {children}
      </Typography>
    </Stack>
  );
}

function MemberSettingsDialog({
  canManageMembers,
  currentUserId,
  ledger,
  member,
  onClose,
  onSaved,
  updateLedgerSettingsAction,
}: {
  canManageMembers: boolean;
  currentUserId: string;
  ledger: LedgerSettingsView["ledger"];
  member: LedgerSettingsMember | null;
  onClose: () => void;
  onSaved: () => void;
  updateLedgerSettingsAction: SettingsAction;
}) {
  if (!member) return null;

  return (
    <MemberSettingsDialogContent
      canManageMembers={canManageMembers}
      currentUserId={currentUserId}
      key={member.userId}
      ledger={ledger}
      member={member}
      onClose={onClose}
      onSaved={onSaved}
      updateLedgerSettingsAction={updateLedgerSettingsAction}
    />
  );
}

function MemberSettingsDialogContent({
  canManageMembers,
  currentUserId,
  ledger,
  member,
  onClose,
  onSaved,
  updateLedgerSettingsAction,
}: {
  canManageMembers: boolean;
  currentUserId: string;
  ledger: LedgerSettingsView["ledger"];
  member: LedgerSettingsMember;
  onClose: () => void;
  onSaved: () => void;
  updateLedgerSettingsAction: SettingsAction;
}) {
  const [displayName, setDisplayName] = useState(member.displayName);
  const [displayColor, setDisplayColor] = useState(member.displayColor);
  const [role, setRole] = useState(member.role);
  const roleMenu = useSelectBackLayer(1);

  const isSelf = member.userId === currentUserId;
  const canEditProfile = canManageMembers || isSelf;
  const canEditRole = canManageMembers && member.role !== "owner";

  const form = useSettingsForm({
    fields: {
      memberDisplayName: displayName,
      memberDisplayColor: displayColor,
      memberRole: role,
    },
    action: updateLedgerSettingsAction,
    onClose,
    onSaved: () => {
      onClose();
      onSaved();
    },
  });

  return (
    <AccountFormDialogShell onClose={form.guard.requestClose} open>
      <Stack
        component="form"
        action={form.submit}
        id={form.formId}
        key={member.userId}
        spacing={2.2}
        useFlexGap
      >
        <input name="intent" type="hidden" value="member" />
        <input name="ledgerId" type="hidden" value={ledger.id} />
        {canEditProfile ? (
          <input name="memberUserId" type="hidden" value={member.userId} />
        ) : null}
        {canEditProfile && !canEditRole ? (
          <input name="memberRole" type="hidden" value={member.role} />
        ) : null}

        <Stack direction="row" spacing={1.2} sx={dialogHeaderSx}>
          <Typography component="h2" sx={dialogTitleSx}>
            成员设置
          </Typography>
          <IconButton
            aria-label="关闭"
            onClick={form.guard.requestClose}
            sx={dialogCloseSx}
          >
            <CloseRoundedIcon />
          </IconButton>
        </Stack>

        {!canEditProfile ? (
          <HelperText>普通成员只能修改自己的当前账本昵称和个性色。</HelperText>
        ) : null}

        <SettingsField icon={<PersonRoundedIcon />} label="当前账本昵称">
          <TextField
            autoComplete="off"
            disabled={!canEditProfile || form.pending}
            fullWidth
            name={canEditProfile ? "memberDisplayName" : undefined}
            onChange={(event) => setDisplayName(event.target.value)}
            required={canEditProfile}
            slotProps={{ htmlInput: { "aria-label": "当前账本昵称" } }}
            value={displayName}
          />
        </SettingsField>

        <SettingsDivider />

        <Stack spacing={1.2}>
          <Stack direction="row" spacing={1.4} sx={{ alignItems: "center" }}>
            <IconBox>
              <PaletteRoundedIcon />
            </IconBox>
            <Stack spacing={0.65} sx={{ flex: 1, minWidth: 0 }}>
              <Typography component="p" sx={fieldLabelSx}>
                当前账本个性色
              </Typography>
              {canEditProfile ? (
                <input
                  name="memberDisplayColor"
                  type="hidden"
                  value={displayColor}
                />
              ) : null}
              <Stack
                aria-label="当前账本个性色"
                direction="row"
                role="radiogroup"
                spacing={1.35}
                sx={colorPickerSx}
              >
                {getVisibleColorOptions(member.displayColor).map((colorKey) => (
                  <ColorRadio
                    checked={colorKey === displayColor}
                    colorKey={colorKey}
                    disabled={!canEditProfile || form.pending}
                    key={colorKey}
                    onChange={setDisplayColor}
                  />
                ))}
              </Stack>
            </Stack>
          </Stack>
        </Stack>

        <SettingsDivider />

        <SettingsField
          icon={<AdminPanelSettingsRoundedIcon />}
          label="成员权限"
        >
          <TextField
            disabled={!canEditRole || form.pending}
            fullWidth
            name={canEditRole ? "memberRole" : undefined}
            onChange={(event) =>
              setRole(event.target.value as LedgerSettingsMember["role"])
            }
            required={canEditRole}
            select
            slotProps={{
              htmlInput: { "aria-label": "成员权限" },
              select: roleMenu,
            }}
            value={role}
          >
            {ledgerRoleOptions.map((option) => (
              <MenuItem
                disabled={option.value === "owner" && member.role !== "owner"}
                key={option.value}
                value={option.value}
              >
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </SettingsField>

        <Stack direction="row" spacing={1.5} sx={{ pt: 0.4 }}>
          <Button
            fullWidth
            onClick={form.guard.requestClose}
            sx={cancelButtonSx}
            type="button"
            variant="outlined"
          >
            取消
          </Button>
          <PrimaryActionButton
            disabled={!canEditProfile}
            pending={form.pending}
            pendingLabel={actionPendingMessages.save}
            fullWidth
            type="submit"
          >
            保存修改
          </PrimaryActionButton>
        </Stack>
      </Stack>
      <UnsavedChangesDialog {...form.guard.dialogProps} />
    </AccountFormDialogShell>
  );
}

function ColorRadio({
  checked,
  colorKey,
  disabled = false,
  onChange,
}: {
  checked: boolean;
  colorKey: ThemeColorKey;
  disabled?: boolean;
  onChange: (colorKey: ThemeColorKey) => void;
}) {
  const colorToken = themeColorTokens[colorKey];

  return (
    <Box component="label" sx={colorOptionLabelSx(disabled)}>
      <input
        aria-label={colorToken.label}
        checked={checked}
        disabled={disabled}
        form=""
        name="memberDisplayColorOption"
        onChange={() => onChange(colorKey)}
        style={visuallyHiddenInputStyle}
        type="radio"
        value={colorKey}
      />
      <Box component="span" sx={colorSwatchSx(colorToken.accent)}>
        <CheckRoundedIcon />
      </Box>
    </Box>
  );
}

function getVisibleColorOptions(currentColor: ThemeColorKey) {
  return (ledgerMemberColorOptions as readonly ThemeColorKey[]).includes(
    currentColor,
  )
    ? ledgerMemberColorOptions
    : ([currentColor, ...ledgerMemberColorOptions] as const);
}

const iconBoxSx = {
  alignItems: "center",
  bgcolor: "var(--user-theme-icon-badge-bg)",
  borderRadius: "50%",
  color: "var(--user-theme-icon-badge-color)",
  display: "inline-flex",
  flexShrink: 0,
  height: 46,
  justifyContent: "center",
  width: 46,
  "& .MuiSvgIcon-root": {
    fontSize: 26,
  },
};

const fieldLabelSx = {
  color: "text.secondary",
  fontSize: 14,
  fontWeight: 700,
};

const dividerSx = {
  borderTop: "1px solid",
  borderColor: "divider",
  ml: 7.35,
};

const helperTextSx = {
  alignItems: "center",
  color: "text.secondary",
  px: 0.4,
} as const;

const helperIconSx = {
  alignItems: "center",
  color: "var(--user-theme-action-text)",
  display: "inline-flex",
  flexShrink: 0,
  "& .MuiSvgIcon-root": {
    fontSize: 18,
  },
};

const dialogHeaderSx = {
  alignItems: "center",
  minHeight: 42,
};

const dialogTitleSx = {
  ...typographyStyles.pageTitle,
  flex: 1,
  fontSize: 25,
  fontWeight: 900,
};

const dialogCloseSx = {
  color: "text.secondary",
};

const colorPickerSx = {
  alignItems: "center",
  flexWrap: "wrap",
  pl: { xs: 0.2, sm: 0.4 },
};

function colorOptionLabelSx(disabled: boolean) {
  return {
    cursor: disabled ? "default" : "pointer",
    display: "inline-flex",
    opacity: disabled ? 0.55 : 1,
    position: "relative",
    "& input:checked + span": {
      borderColor: "var(--user-theme-action-text)",
      boxShadow: "0 0 0 3px rgba(233, 161, 58, 0.18)",
      transform: "scale(1.06)",
    },
    "& input:checked + span .MuiSvgIcon-root": {
      opacity: 1,
    },
  } as const;
}

const visuallyHiddenInputStyle = {
  height: 1,
  opacity: 0,
  position: "absolute",
  width: 1,
} as const;

function colorSwatchSx(accent: string) {
  return {
    alignItems: "center",
    bgcolor: accent,
    border: "3px solid",
    borderColor: "transparent",
    borderRadius: "50%",
    color: "common.white",
    display: "inline-flex",
    height: 42,
    justifyContent: "center",
    transition: "transform 160ms ease, box-shadow 160ms ease",
    width: 42,
    "& .MuiSvgIcon-root": {
      fontSize: 23,
      opacity: 0,
    },
  } as const;
}

const cancelButtonSx = {
  borderColor: "var(--user-theme-action-text)",
  borderRadius: `${designTokens.radius.full}px`,
  color: "text.secondary",
  fontWeight: 900,
  minHeight: 48,
};

const pageSx = {
  pb: `calc(${bottomNavigationLayout.shellPaddingBottom} + 24px)`,
};

const summaryIconSx = {
  alignItems: "center",
  bgcolor: "var(--user-theme-icon-badge-bg)",
  borderRadius: "50%",
  color: "var(--user-theme-icon-badge-color)",
  display: "inline-flex",
  flexShrink: 0,
  height: 56,
  justifyContent: "center",
  width: 56,
  "& .MuiSvgIcon-root": {
    fontSize: 30,
  },
};

const summaryNameSx = {
  ...typographyStyles.cardTitle,
  fontSize: 20,
};

const currentChipSx = {
  ...typographyStyles.chipBadge,
  bgcolor: "var(--user-theme-business-completed-bg)",
  color: "var(--user-theme-business-completed-text)",
  flexShrink: 0,
  fontWeight: 800,
};
