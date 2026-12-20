import type { AccountType } from "internal/account";
import type { EmbeddedWorksheetPhoto } from "internal/dataImport/entity/parsedTable";

/** 随手记导出文件里的工作表名。 */
export type SuishoujiSheetName =
  | "支出"
  | "收入"
  | "转账"
  | "余额变更"
  | "负债变更";

/** 随手记文件中的一行在原文件里的位置，用于把问题对应回原表。 */
export type SuishoujiRowOrigin = {
  rowNumber: number;
  sheet: SuishoujiSheetName;
};

export type SuishoujiAccount = {
  currency: string;
  name: string;
};

export type SuishoujiIncomeExpenseRow = {
  account: SuishoujiAccount;
  amount: string;
  childCategoryName: string;
  dateText: string;
  merchant: string;
  note: string;
  origin: SuishoujiRowOrigin;
  /** 「项目」列；按用户选择不导入或写进备注。 */
  project: string;
  parentCategoryName: string;
  photos: EmbeddedWorksheetPhoto[];
  type: "expense" | "income";
};

export type SuishoujiTransferRow = {
  amount: string;
  dateText: string;
  fromAccount: SuishoujiAccount;
  merchant: string;
  note: string;
  origin: SuishoujiRowOrigin;
  /** 「项目」列；按用户选择不导入或写进备注。 */
  project: string;
  toAccount: SuishoujiAccount;
};

/** 「余额变更」与「负债变更」：金额为带符号的余额差值。 */
export type SuishoujiBalanceAdjustmentRow = {
  account: SuishoujiAccount;
  amount: string;
  dateText: string;
  note: string;
  origin: SuishoujiRowOrigin;
  /** 「项目」列；按用户选择不导入或写进备注。 */
  project: string;
};

export type SuishoujiWorkbook = {
  adjustments: SuishoujiBalanceAdjustmentRow[];
  /** 「成员」列有内容；本应用没有对应字段，不导入，只用于提醒。 */
  hasMemberColumn: boolean;
  incomeExpenses: SuishoujiIncomeExpenseRow[];
  /** 转账表里的照片张数；本应用的转账没有照片，不导入。 */
  transferPhotoCount: number;
  transfers: SuishoujiTransferRow[];
};

/** 从备注里识别出的一个商家（同样写法的多行合为一组）。 */
export type SuishoujiNoteMerchantGroup = {
  /** 识别结果的分组键（小写商家名）。 */
  key: string;
  /** 认识的商家：与账本、文件或预设商家同名，默认采用。 */
  known: boolean;
  /** 识别出的商家名，可由用户修改。 */
  merchantName: string;
  /** 例：原备注与拆分后的备注。 */
  example: { note: string; restNote: string };
  rowCount: number;
};

/** 每一行的商家识别结果：商家栏有值 / 从备注识别 / 没有商家。 */
export type SuishoujiMerchantSource =
  | { kind: "column"; merchantName: string }
  | { groupKey: string; kind: "note"; restNote: string }
  | { kind: "none" };

/** 写法相近的一组商家名（#1238）。 */
export type SuishoujiSimilarMerchantGroup = {
  /** 写法相近判定键（见 `getMerchantNameSimilarityKey`）。 */
  key: string;
  names: {
    /** 账本里已有这个商家名（名称、显示名或别名）。 */
    existing: boolean;
    name: string;
    /** 文件里用这个写法的笔数；只在账本里有的写法为 0。 */
    rowCount: number;
  }[];
};

export type SuishoujiImportDecisions = {
  accountTypes: ReadonlyMap<string, AccountType>;
  /** 采用的备注商家：分组键 → 商家名（用户可能改过名字）；不在其中的分组不采用。 */
  acceptedNoteMerchants: ReadonlyMap<string, string>;
  /** 合并写法相近的商家：小写写法 → 合并后的名称；不在其中的写法原样导入。 */
  mergedMerchantNames: ReadonlyMap<string, string>;
  includePhotos: boolean;
  /** 「项目」列写进备注；否则不导入。 */
  projectToNote: boolean;
  /**
   * 跨币种转账的到账金额：「转账」表行号 → 金额。随手记只导出转出金额，
   * 到账金额按转账当天的汇率算出。
   */
  transferTargetAmounts: ReadonlyMap<number, string>;
};
