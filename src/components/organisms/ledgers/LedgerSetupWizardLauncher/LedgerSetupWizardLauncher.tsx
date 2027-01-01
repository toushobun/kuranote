"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";

import { translate } from "i18n/translate";
import { ErrorState } from "molecules/ui/ErrorState";
import { WizardDialog } from "molecules/ui/WizardDialog/WizardDialog";
import { LoadingState } from "molecules/ui/LoadingState";
import { LedgerSetupWizard } from "organisms/ledgers/LedgerSetupWizard/LedgerSetupWizard";

import type { useLedgerSetupWizardLauncher } from "./useLedgerSetupWizardLauncher";

type LedgerSetupWizardLauncherProps = {
  completeHref?: string;
  launcher: ReturnType<typeof useLedgerSetupWizardLauncher>;
};

/**
 * 首页与账本管理页共用的「打开创建账本向导」弹框：读取中、读取失败与向导本身。
 * 入口按钮调用 useLedgerSetupWizardLauncher 的 openWizard。
 * 已有创建中账本时向导恢复到上次的步骤；从「新增账本」等创建入口打开时在顶部提示条说明。
 */
export function LedgerSetupWizardLauncher({
  completeHref,
  launcher,
}: LedgerSetupWizardLauncherProps) {
  const { cancel, closeWizard, retry, revealed, state, wizardActions } =
    launcher;

  return (
    <>
      {state.status === "ready" ? (
        <LedgerSetupWizard
          actions={wizardActions}
          completeHref={completeHref}
          defaultRootCategories={state.view.defaultRootCategories}
          defaults={state.view.defaults}
          initialNotice={
            state.intent === "create" && state.view.progress ? "draft" : null
          }
          onClose={closeWizard}
          open
          progress={state.view.progress}
          revealLayer={revealed}
        />
      ) : null}

      <WizardDialog
        closeLabel={translate("ledgerSetup.entry.close")}
        closeAlignment="start"
        ariaLabel={
          state.status === "error"
            ? translate("ledgerSetup.entry.loadErrorTitle")
            : translate("ledgerSetup.entry.loading")
        }
        onClose={cancel}
        open={state.status === "loading" || state.status === "error"}
        revealLayer={revealed}
      >
        <Box sx={bodySx}>
          {state.status === "error" ? (
            <ErrorState
              action={
                <Button onClick={retry} variant="outlined">
                  {translate("ledgerSetup.entry.retry")}
                </Button>
              }
              description={state.message}
              title={translate("ledgerSetup.entry.loadErrorTitle")}
            />
          ) : (
            <LoadingState
              description={null}
              title={translate("ledgerSetup.entry.loading")}
            />
          )}
        </Box>
      </WizardDialog>
    </>
  );
}

const bodySx = {
  px: { xs: 2, sm: 3 },
  py: 2,
};
