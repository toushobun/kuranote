export const transactionBusinessBadge = {
  transactionBusinessBadgeConfig: {
    pendingReimbursement: {
      description: "这笔支出已进入报销流程，尚有未核销余额",
      label: "待报销",
    },
    reimbursed: {
      description: "这笔支出已由报销收入完成核销",
      label: "已报销",
    },
    surplus: {
      description: "这笔退款或报销超过了原支出可抵消金额，超出部分计入收入",
      label: "倒赚",
    },
    refunded: {
      description: "这笔支出已由退款收入完成核销",
      label: "已退款",
    },
    settled: {
      description: "这笔支出已由退款和报销收入共同完成核销",
      label: "已结清",
    },
    refundOffset: {
      description: "这笔支出中由退款收入核销的金额",
      label: "退款核销",
    },
    reimbursementOffset: {
      description: "这笔支出中由报销收入核销的金额",
      label: "报销核销",
    },
    refundIncome: {
      description: "这笔收入是退款核销来源",
      label: "退款收入",
    },
    reimbursementIncome: {
      description: "这笔收入是报销核销来源",
      label: "报销收入",
    },
  },
} as const;
