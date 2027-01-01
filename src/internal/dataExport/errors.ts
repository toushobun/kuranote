import {
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import { translate } from "i18n/translate";

export const dataExportErrorMessages = {
  accountSeparator: translate(
    "dataExportErrors.dataExportError.accountSeparator",
  ),
  incompleteData: translate("dataExportErrors.dataExportError.incompleteData"),
  invalidScope: translate("dataExportErrors.dataExportError.invalidScope"),
  exportFailed: translate("dataExportErrors.dataExportError.exportFailed"),
  downloadFailed: translate("dataExportErrors.dataExportError.downloadFailed"),
} as const;

export class IncompleteDataExportError extends RepositoryError {
  constructor() {
    super("data_export_incomplete", dataExportErrorMessages.incompleteData);
  }
}

export class AccountSeparatorDataExportError extends ValidationError {
  constructor() {
    super(
      "data_export_account_separator",
      dataExportErrorMessages.accountSeparator,
    );
  }
}
