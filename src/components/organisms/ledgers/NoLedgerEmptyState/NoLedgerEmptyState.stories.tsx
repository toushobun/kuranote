import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ComponentProps } from "react";

import { noLedgerMessages } from "config/noLedgerMessages";
import {
  createLedgerSetupWizardLauncherStoryActions,
  ledgerSetupWizardStoryDecorators,
} from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardStoryUtils";
import { LedgerSetupWizardLauncher } from "organisms/ledgers/LedgerSetupWizardLauncher/LedgerSetupWizardLauncher";
import { useLedgerSetupWizardLauncher } from "organisms/ledgers/LedgerSetupWizardLauncher/useLedgerSetupWizardLauncher";
import { createLedgerSetupProgressFixture } from "test/mocks/ledgerSetup";
import type { LedgerSetupWizardLauncherActions } from "types/ledgers";

import { NoLedgerEmptyState } from "./NoLedgerEmptyState";

function EmptyStateStory({
  setupWizardActions,
  ...props
}: Omit<ComponentProps<typeof NoLedgerEmptyState>, "launcher"> & {
  setupWizardActions: LedgerSetupWizardLauncherActions;
}) {
  const launcher = useLedgerSetupWizardLauncher(setupWizardActions);

  return (
    <>
      <NoLedgerEmptyState {...props} launcher={launcher} />
      <LedgerSetupWizardLauncher launcher={launcher} />
    </>
  );
}

const progress = createLedgerSetupProgressFixture({
  name: "家庭账本",
  step: 2,
});

const meta = {
  title: "Organisms/Ledgers/NoLedgerEmptyState",
  component: EmptyStateStory,
  args: {
    description: noLedgerMessages.pages.accounts.description,
    setupInProgress: null,
    setupWizardActions: createLedgerSetupWizardLauncherStoryActions(),
  },
  decorators: ledgerSetupWizardStoryDecorators,
} satisfies Meta<typeof EmptyStateStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Create: Story = {
  name: "创建账本",
};

export const Resume: Story = {
  name: "继续创建",
  args: {
    setupInProgress: {
      id: progress.setup.id,
      name: progress.setup.name,
      step: progress.setup.step,
    },
    setupWizardActions: createLedgerSetupWizardLauncherStoryActions(progress),
  },
};
