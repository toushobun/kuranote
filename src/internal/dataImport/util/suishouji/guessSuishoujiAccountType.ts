import type { AccountType } from "internal/account";

// 按顺序匹配，先匹配到的类型优先；「卡」放在最后，避免把「西瓜卡」等交通卡判成银行卡。
const accountTypeRules: readonly [RegExp, AccountType][] = [
  [/现金|現金|cash/iu, "cash"],
  [/信用|credit|カード|card|jcb|visa|master|amex/iu, "credit_card"],
  [
    /微信|支付宝|wechat|alipay|paypay|suica|icoca|pasmo|西瓜卡|nanaco|waon|edy|电子|钱包|ペイ|pay/iu,
    "e_money",
  ],
  [/银行|銀行|bank|debit|储蓄|借记|卡/iu, "bank"],
];

/** 随手记账户没有类型，按名称猜一个默认值，导入前用户可以修改（#876）。 */
export function guessSuishoujiAccountType(name: string): AccountType {
  return (
    accountTypeRules.find(([pattern]) => pattern.test(name))?.[1] ?? "other"
  );
}
