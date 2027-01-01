import { translate } from "i18n/translate";
import { LedgerSetupAccountsStep } from "organisms/ledgers/LedgerSetupAccountsStep/LedgerSetupAccountsStep";
import { LedgerSetupBasicInfoStep } from "organisms/ledgers/LedgerSetupBasicInfoStep/LedgerSetupBasicInfoStep";
import { LedgerSetupConfirmStep } from "organisms/ledgers/LedgerSetupConfirmStep/LedgerSetupConfirmStep";
import { LedgerSetupFeaturesStep } from "organisms/ledgers/LedgerSetupFeaturesStep/LedgerSetupFeaturesStep";
import { LedgerSetupInviteStep } from "organisms/ledgers/LedgerSetupInviteStep/LedgerSetupInviteStep";
import { LedgerSetupMerchantsStep } from "organisms/ledgers/LedgerSetupMerchantsStep/LedgerSetupMerchantsStep";

import type { LedgerSetupWizardStepDefinition } from "./ledgerSetupWizardStepTypes";

/**
 * 向导步骤注册表，顺序即步骤顺序，与进度条一一对应。
 * 第 1～5 步与 ledger.setup_step（1～5）一一对应；第 6 步在完成写入后进入。
 * 第 6 步之后的完成页不计入进度条，不在此注册，由骨架单独显示。
 */
export const ledgerSetupWizardSteps: readonly LedgerSetupWizardStepDefinition[] =
  [
    {
      Component: LedgerSetupBasicInfoStep,
      key: "basicInfo",
      get label() {
        return translate("ledgerSetup.wizard.steps.basicInfo");
      },
    },
    {
      Component: LedgerSetupAccountsStep,
      key: "accounts",
      get label() {
        return translate("ledgerSetup.wizard.steps.accounts");
      },
    },
    {
      Component: LedgerSetupMerchantsStep,
      key: "merchants",
      get label() {
        return translate("ledgerSetup.wizard.steps.merchants");
      },
    },
    {
      Component: LedgerSetupFeaturesStep,
      key: "features",
      get label() {
        return translate("ledgerSetup.wizard.steps.features");
      },
    },
    {
      Component: LedgerSetupConfirmStep,
      key: "confirm",
      get label() {
        return translate("ledgerSetup.wizard.steps.confirm");
      },
    },
    {
      Component: LedgerSetupInviteStep,
      key: "invite",
      get label() {
        return translate("ledgerSetup.wizard.steps.invite");
      },
    },
  ];

/** 账本完成写入前的最后一步（确认一览）。此后账本已完成，关闭向导无需确认。 */
export const ledgerSetupLastDraftStep = 5;
