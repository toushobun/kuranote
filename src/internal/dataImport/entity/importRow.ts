import type { AccountType } from "internal/account";

export type ImportPaymentAccount = {
  accountCurrency: string;
  accountHolder: string | null;
  accountName: string;
  accountType: AccountType;
  amount: string | null;
};

export type IncomeExpenseImportRow = {
  payments: ImportPaymentAccount[];
  amount: number;
  billRef: string | null;
  childCategoryName: string | null;
  /** 留空表示无商家（#1143）。 */
  merchantName: string | null;
  merchantTag: string | null;
  note: string | null;
  parentCategoryName: string;
  rowNumber: number;
  transactionAt: string;
  transactionType: "expense" | "income";
  pendingReimbursement?: boolean;
  originalExpenseRow?: number;
  isLinkTarget?: boolean;
};

export type TransferImportRow = {
  amount: number;
  targetAmount?: number | null;
  feeAmount?: number | null;
  fromAccountCurrency: string;
  fromAccountHolder: string | null;
  fromAccountName: string;
  fromAccountType: AccountType;
  note: string | null;
  rowNumber: number;
  toAccountCurrency: string;
  toAccountHolder: string | null;
  toAccountName: string;
  toAccountType: AccountType;
  transactionAt: string;
};

export type BalanceAdjustmentImportRow = {
  accountCurrency: string;
  accountHolder: string | null;
  accountName: string;
  accountType: AccountType;
  amount: number;
  note: string | null;
  rowNumber: number;
  transactionAt: string;
};

export type ImportTransactionGroup = {
  attachmentIds?: string[];
  items: IncomeExpenseImportRow[];
  rowNumbers: number[];
};

/** 导入执行的最小单位：一个收支交易组，或一条转账、余额变更。 */
export type ImportExecutionUnit =
  | { group: ImportTransactionGroup; kind: "incomeExpense" }
  | { kind: "transfer"; row: TransferImportRow }
  | { kind: "balanceAdjustment"; row: BalanceAdjustmentImportRow };
