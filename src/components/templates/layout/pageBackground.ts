// html 根据页面上的 data-page-background 切换文档画布颜色（见 app/globals.css）。
// 不带 "use client"：服务端骨架与客户端外框共用同一个值。
export const pageBackgroundAttribute = "data-page-background";

/** 记一笔：手机上全屏层盖住整页，状态栏一带也要与全屏层同色（#1204）。 */
export const transactionEntryPageBackground = "transaction-entry";
