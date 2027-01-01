// 首页问候语字体（站酷快乐体）只打包问候语会用到的字：从下列来源收集字符。
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const repoRoot = fileURLToPath(new URL("../../", import.meta.url));

// 问候语文案所在的源文件（整份文件的字都收进来，注释里多几个字无妨）。
const sourceFiles = [
  "src/config/homeGreetingMessages.ts",
  "src/i18n/messages/zh-CN/homeGreeting.ts",
  "src/i18n/messages/zh-CN/ledgerSetup.ts",
  "src/components/templates/dashboard/Dashboard.tsx",
];

function holidayNames() {
  const chineseDays = require("chinese-days/dist/chinese-days.json");
  const { holidays: japanHolidays } = require("@holiday-jp/holiday_jp");
  return [
    ...Object.values(chineseDays.holidays).map((value) => value.split(",")[1]),
    ...Object.values(japanHolidays).map((holiday) => holiday.name),
  ];
}

const asciiPrintable = Array.from({ length: 0x7e - 0x20 + 1 }, (_, i) =>
  String.fromCharCode(0x20 + i),
).join("");

/** 返回去重、排序后的字符串（不含换行等控制字符）。 */
export function collectGreetingFontChars() {
  const text = [
    asciiPrintable,
    ...sourceFiles.map((file) => readFileSync(repoRoot + file, "utf8")),
    ...holidayNames(),
  ].join("");
  const chars = new Set(
    Array.from(text).filter((char) => char.codePointAt(0) >= 0x20),
  );
  return Array.from(chars).sort().join("");
}
