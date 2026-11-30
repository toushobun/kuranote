import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { noLedgerMessages } from "config/noLedgerMessages";
import {
  createLedgerSetupWizardLauncherStoryActions,
  ledgerSetupWizardStoryDecorators,
} from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardStoryUtils";

import { NoLedgerPageTemplate } from "./NoLedgerPage";

const meta = {
  title: "Templates/Ledgers/NoLedgerPageTemplate",
  component: NoLedgerPageTemplate,
  args: {
    ...noLedgerMessages.pages.accounts,
    setupInProgress: null,
    setupWizardActions: createLedgerSetupWizardLauncherStoryActions(),
  },
  decorators: ledgerSetupWizardStoryDecorators,
} satisfies Meta<typeof NoLedgerPageTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithBack: Story = {
  name: "账户管理",
};

export const WithoutBack: Story = {
  name: "明细",
  args: {
    ...noLedgerMessages.pages.transactions,
    back: undefined,
  },
};
