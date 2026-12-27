"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { PendingSpinner } from "atoms/ui/PendingSpinner/PendingSpinner";
import {
  transactionColorSchemes,
  userErrorMessages,
  type TransactionColorScheme,
} from "internal/user";
import { useInstantSetting } from "lib/react/useInstantSetting";
import { ActionFailureFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { useUserTheme } from "theme/UserThemeProvider";
import {
  selectableOptionLabelSx,
  selectableOptionSx,
  settingOptionGroupTitleSx,
} from "theme/selectableOptionSx";
import { designTokens } from "theme/theme";
import { getUserThemeCssVariables } from "theme/userThemeCssVariables";
import type { UserThemeKey } from "theme/userThemeTokens";
import type { TransactionColorSchemeAction } from "types/user";

const pickerText = {
  errorTitle: "保存失败",
  title: "收支颜色",
} as const;

const schemeLabels: Record<TransactionColorScheme, string> = {
  expense_green_income_red: "支出绿 / 收入红",
  expense_red_income_green: "支出红 / 收入绿",
};

type TransactionColorSchemePickerProps = {
  action: TransactionColorSchemeAction;
};

export function TransactionColorSchemePicker({
  action,
}: TransactionColorSchemePickerProps) {
  const { setTransactionColorScheme, themeKey, transactionColorScheme } =
    useUserTheme();
  // 点了立即换色再写库；保存中在新选项上显示小转圈，失败回到原配色。
  const colorScheme = useInstantSetting({
    apply: setTransactionColorScheme,
    failureMessage: userErrorMessages.transactionColorSchemeUpdateFailed,
    submit: (next) => {
      const formData = new FormData();
      formData.set("transactionColorScheme", next);
      return action({}, formData);
    },
    value: transactionColorScheme,
  });

  return (
    <>
      <Stack spacing={1.25}>
        <Box>
          <Typography component="h3" sx={settingOptionGroupTitleSx}>
            {pickerText.title}
          </Typography>
        </Box>

        <Stack aria-busy={colorScheme.pending} spacing={1}>
          {transactionColorSchemes.map((scheme) => (
            <SchemeOption
              isPending={colorScheme.pendingTarget === scheme}
              isSelected={transactionColorScheme === scheme}
              key={scheme}
              onSelect={() => void colorScheme.change(scheme, scheme)}
              scheme={scheme}
              themeKey={themeKey}
            />
          ))}
        </Stack>
      </Stack>

      <ActionFailureFeedback
        state={colorScheme.failure}
        title={pickerText.errorTitle}
      />
    </>
  );
}

function SchemeOption({
  isPending,
  isSelected,
  onSelect,
  scheme,
  themeKey,
}: {
  isPending: boolean;
  isSelected: boolean;
  onSelect: () => void;
  scheme: TransactionColorScheme;
  themeKey: UserThemeKey;
}) {
  const variables = getUserThemeCssVariables(themeKey, scheme);

  return (
    <ButtonBase
      aria-pressed={isSelected}
      onClick={onSelect}
      sx={selectableOptionSx(isSelected)}
    >
      <Stack spacing={0.8} sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="span" sx={selectableOptionLabelSx}>
          {schemeLabels[scheme]}
        </Typography>
        <Stack direction="row" spacing={1}>
          <ColorPreview
            background={variables["--user-theme-negative-bg"]}
            color={variables["--user-theme-negative-amount"]}
            label="支出"
          />
          <ColorPreview
            background={variables["--user-theme-income-bg"]}
            color={variables["--user-theme-income-amount"]}
            label="收入"
          />
        </Stack>
      </Stack>

      <PendingSpinner color="primary" pending={isPending} size={20}>
        {isSelected ? (
          <CheckRoundedIcon aria-label="已选择" color="primary" />
        ) : null}
      </PendingSpinner>
    </ButtonBase>
  );
}

function ColorPreview({
  background,
  color,
  label,
}: {
  background: string;
  color: string;
  label: string;
}) {
  return (
    <Box
      component="span"
      sx={{
        bgcolor: background,
        borderRadius: `${designTokens.radius.lg}px`,
        color,
        fontSize: 12,
        fontWeight: 700,
        px: 1,
        py: 0.5,
      }}
    >
      {label}
    </Box>
  );
}
