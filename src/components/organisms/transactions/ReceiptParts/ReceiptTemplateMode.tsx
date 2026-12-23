"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * 小票只用来设定「记什么」（定期记账的内容）：
 * 不显示日期时间与照片，转账金额可以是 0（每次记账时再填）。
 */
const ReceiptTemplateModeContext = createContext(false);

export function ReceiptTemplateModeProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ReceiptTemplateModeContext.Provider value>
      {children}
    </ReceiptTemplateModeContext.Provider>
  );
}

export function useReceiptTemplateMode() {
  return useContext(ReceiptTemplateModeContext);
}
