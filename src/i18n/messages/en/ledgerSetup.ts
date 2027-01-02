import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerSetup = {
  wizard: {
    close: "Close ledger setup",
    dismissNotice: "Dismiss notice",
    next: "Next",
    previous: "Back",
    progressLabel: "Setup progress",
    stepStatus: {
      completed: "Completed",
      upcoming: "Not started",
    },
    steps: {
      accounts: "Accounts",
      basicInfo: "Basics",
      confirm: "Confirm",
      features: "Features",
      invite: "Invite",
      merchants: "Merchants",
    },
    saveErrorTitle: "Could not save setup progress",
    cleanExitDescription:
      "The ledger isn't finished yet. Save your progress and exit?",
    title: "Create ledger",
  },
  basicInfo: {
    errorTitle: "Could not save the ledger",
    title: "Let's name your ledger",
  },
  merchants: {
    nextWithCount: "Next · {count} selected",
    noTemplate: {
      description: "You can go straight to the next step",
      title: "Choose your region first",
    },
    title: "Pick the places you often go",
  },
  features: {
    title: "Do you need these features?",
  },
  confirm: {
    accounts: {
      skippedDescription: "You need to add accounts before recording",
      title: "Accounts",
      titleWithCount: "Accounts ({count})",
    },
    basicInfo: {
      colorLabel: "Color: {colorLabel}",
      title: "Basics",
    },
    categories: {
      more: "and {count} more",
      showAllLabel: "Show all {count} categories",
      title: "Categories (created automatically)",
    },
    complete: "Finish",
    description: 'The following will be added to "{ledgerName}"',
    edit: "Edit",
    editLabel: "Edit {sectionTitle}",
    features: {
      disabled: "Off",
      enabled: "On",
      multiAccountPayment: "Multi-account payments",
      specialStatus: "Reimbursement & refund status",
      title: "Features",
    },
    merchants: {
      skippedDescription: "You need to add merchants before recording",
      tagCountLabel: "{tagName} {count}",
      title: "Merchants",
      titleWithCount: "Merchants ({count})",
    },
    skipped: "Skipped",
    title: "Quick check and you’re done",
  },
  invite: {
    createdNotice: "Ledger created. You can start recording now",
    description: "Once they join, records sync in real time",
    finish: "Done",
    loadErrorTitle: "Could not load invited members",
    loading: "Loading invited members",
    retry: "Retry",
    title: "Invite family to record together",
  },
  complete: {
    description: '"{ledgerName}" is ready',
    illustrationLabel: "Ledger ready illustration",
    startJourney: "Start recording",
    stats: {
      accounts: "Accounts",
      merchants: "Merchants",
      placeholderMembers: "Pending members",
    },
    summaryLabel: "What was added",
    title: "All set!",
  },
  entry: {
    close: "Close",
    continue: "Continue setup",
    continueCardTitle: '"{ledgerName}" is not finished yet',
    continueLedger: "Continue setting up {ledgerName}",
    dashboardSubtitle: "Finish setup and you can get started",
    dashboardTitle: "Your ledger is almost ready",
    draftNotice: "You have a ledger draft. Finish setting it up first, or",
    restart: "start over",
    inProgressLabel: "In progress",
    loadErrorTitle: "Could not load ledger setup",
    loading: "Opening ledger setup",
    progress: "Step {step} · {stepLabel}",
    progressLabel: "Setup progress",
    retry: "Retry",
    stepCount: "Step {step} / {stepCount}",
  },
  abandon: {
    abandon: "Abandon setup",
    cancel: "Cancel",
    title: 'Abandon "{name}"?',
    description:
      "Everything you entered will be deleted and cannot be restored.",
  },
  accounts: {
    checklist: {
      groupCheckboxLabel: 'Select all accounts in "{name}"',
      groupSelectedCount: "{selected} / {total}",
    },
    limitReached: "You can have up to {maxAccounts} accounts. Select fewer",
    nextWithCount: "Next · {count} selected",
    title: "How do you usually pay?",
  },
  template: {
    merchantTags: {
      supermarket: "Supermarkets",
      convenience_store: "Convenience stores",
      restaurant: "Dining",
      shopping: "Shopping & subscriptions",
      department_store: "Department stores",
      transport: "Transport",
      travel: "Travel & lodging",
      entertainment: "Entertainment",
      living_expenses: "Bills & utilities",
      public_service: "Public services",
    },
    cashAccount: {
      jp: "JPY cash",
      cn: "CNY cash",
    },
  },
} as const satisfies LocaleMessages["ledgerSetup"];
