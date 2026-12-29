import { pickerFrequentCountRange } from "internal/user";

// 收支账户步骤的推荐账户、商家选择步骤的常用商家（按全期间交易次数）都按可选上限读取，
// 实际显示几个由用户在抽屉设置里选（默认推荐 3 个、常用 8 个），改了不用重新读取。
// 常用商家只列自己亲手记过的商家，不用其他成员的记录补齐，不足就少显示；导入的记录不算。
export const recommendedAccountLimit = pickerFrequentCountRange.max;
export const frequentMerchantLimit = pickerFrequentCountRange.max;

// 自动带出付款账户时只在前 3 个推荐账户里找同币种的（与显示个数无关，预定义）。
export const recommendedAccountPrefillLimit = 3;

// 从商家记账时，小分类出现的记录数达到样本数（该商家最近的记录数，最多 20 笔）的一半（向上取整）
// 才自动添加明细，每笔记录只计一次（预定义）。
export const automaticCategoryRecordRatio = 1 / 2;

// 自动添加明细的记录数下限：样本不足时也至少 2 笔；只有 1 笔记录时下限取样本数，该记录的小分类全部加入（预定义）。
export const automaticCategoryMinimumRecordCount = 2;

// 从商家记账的金额键盘最多提供 4 个常用金额（预定义）。
export const frequentAmountLimit = 4;

// 从商家记账的常用金额至少出现 2 次，排除只出现一次的金额（预定义）。
export const frequentAmountMinimumOccurrenceCount = 2;
