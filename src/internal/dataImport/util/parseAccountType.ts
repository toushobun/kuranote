import { translate } from "i18n/translate";
import { getAccountTypeLabelsText, type AccountType } from "internal/account";
import {
  findImportAccountType,
  localizeImportColumn,
} from "internal/dataImport/entity/importLocalization";

export type ParseAccountTypeResult =
  | { ok: true; value: AccountType }
  | { message: string; ok: false };

/**
 * 把「账户类型」列的标签（去掉首尾空格后，三种语言都认）映射成 `AccountType`。
 * 该列必填：空值或无法识别的值都返回可直接展示的错误，不兜底为「其他」。
 */
export function parseAccountType(
  text: string,
  column: string,
): ParseAccountTypeResult {
  const label = text.trim();
  const columnName = localizeImportColumn(column);
  if (!label) {
    return {
      message: translate("dataImportExport.dataImportAccountType.required", {
        column: columnName,
        accountTypes: getAccountTypeLabelsText(),
      }),
      ok: false,
    };
  }
  // 三种语言的写法都认（#1148）。
  const type = findImportAccountType(label);
  return type
    ? { ok: true, value: type }
    : {
        message: translate("dataImportExport.dataImportAccountType.invalid", {
          column: columnName,
          value: label,
          accountTypes: getAccountTypeLabelsText(),
        }),
        ok: false,
      };
}
