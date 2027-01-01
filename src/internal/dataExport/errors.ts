import {
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import { translatedMessages } from "i18n/translatedMessages";

export const dataExportErrorMessages = translatedMessages({
  accountSeparator: "dataExportErrors.dataExportError.accountSeparator",
  incompleteData: "dataExportErrors.dataExportError.incompleteData",
  invalidScope: "dataExportErrors.dataExportError.invalidScope",
  exportFailed: "dataExportErrors.dataExportError.exportFailed",
  downloadFailed: "dataExportErrors.dataExportError.downloadFailed",
});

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
