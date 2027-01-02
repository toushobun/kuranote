import { getCurrentLocale } from "i18n/translate";
import type { AppLocale } from "i18n/locales";
import type { LocaleMessages } from "i18n/localeMessagesType";
import { accountType as enAccountType } from "i18n/messages/en/accountType";
import { dataImportFormat as enFormat } from "i18n/messages/en/dataImportFormat";
import { accountType as jaAccountType } from "i18n/messages/ja/accountType";
import { dataImportFormat as jaFormat } from "i18n/messages/ja/dataImportFormat";
import { accountType as zhAccountType } from "i18n/messages/zh-CN/accountType";
import { dataImportFormat as zhFormat } from "i18n/messages/zh-CN/dataImportFormat";
import type { AccountType } from "internal/account/entity/accountType";

import type { ImportSheetKind } from "./importSheetKind";

/**
 * Excel 导入导出的多语言（#1148）：导入、导出的解析逻辑一律用简体中文的列名和取值，
 * 读文件时把三种语言的写法都换成简体中文，写文件时再换成当前语言。
 * 同一个文件可能在别的语言下导出，所以这里同时引入三种语言的写法，不随当前语言变。
 */
const formats: Record<AppLocale, LocaleMessages["dataImportFormat"]> = {
  "zh-CN": zhFormat,
  ja: jaFormat,
  en: enFormat,
};

const accountTypeLabels: Record<AppLocale, LocaleMessages["accountType"]> = {
  "zh-CN": zhAccountType,
  ja: jaAccountType,
  en: enAccountType,
};

type FormatGroup = "columns" | "sheets" | "values";

/** 某一组（列名 / 工作表名 / 取值）里「任意语言的写法 → 简体中文」。 */
function aliasMap(group: FormatGroup) {
  const map = new Map<string, string>();
  for (const format of Object.values(formats)) {
    for (const [key, name] of Object.entries(format[group])) {
      map.set(
        name,
        zhFormat[group][key as keyof (typeof zhFormat)[typeof group]],
      );
    }
  }
  return map;
}

const columnAliases = aliasMap("columns");
const sheetAliases = aliasMap("sheets");
const valueAliases = aliasMap("values");

/** 简体中文 → 当前语言。 */
function localizedMap(group: FormatGroup) {
  const locale = getCurrentLocale();
  const map = new Map<string, string>();
  for (const [key, name] of Object.entries(zhFormat[group])) {
    map.set(
      name,
      formats[locale][group][key as keyof (typeof zhFormat)[typeof group]],
    );
  }
  return map;
}

/** 表头：任意语言的列名换成简体中文；认不出的原样返回（之后按「无法识别的列」提示）。 */
export function toCanonicalImportColumn(name: string): string {
  const trimmed = name.trim();
  return columnAliases.get(trimmed) ?? trimmed;
}

/** 工作表名：任意语言换成简体中文。 */
export function toCanonicalImportSheetName(name: string): string {
  const trimmed = name.trim();
  return sheetAliases.get(trimmed) ?? trimmed;
}

/** 「交易类型」「待报销」等固定取值：任意语言换成简体中文。 */
export function toCanonicalImportValue(value: string): string {
  const trimmed = value.trim();
  return valueAliases.get(trimmed) ?? value;
}

/** 导出、提示里显示的列名（当前语言）。 */
export function localizeImportColumn(canonicalName: string): string {
  return localizedMap("columns").get(canonicalName) ?? canonicalName;
}

/** 导出、提示里显示的工作表名（当前语言）。 */
export function localizeImportSheet(kind: ImportSheetKind): string {
  return formats[getCurrentLocale()].sheets[kind];
}

/** 导出时写的固定取值（当前语言）。 */
export function localizeImportValue(canonicalValue: string): string {
  return localizedMap("values").get(canonicalValue) ?? canonicalValue;
}

/** 「账户类型」列：三种语言的写法都认。 */
export function findImportAccountType(label: string): AccountType | null {
  const trimmed = label.trim();
  for (const labels of Object.values(accountTypeLabels)) {
    for (const [type, option] of Object.entries(labels.accountTypeOptions)) {
      if (option.label === trimmed) return type as AccountType;
    }
  }
  return null;
}
