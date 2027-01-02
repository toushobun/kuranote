import type { LocaleMessages } from "../../localeMessagesType";

export const dataExportErrors = {
  dataExportError: {
    accountSeparator:
      "An account or holder name in your records contains a semicolon, so it cannot be exported. Rename it and try again.",
    incompleteData:
      "The transaction data is incomplete and cannot be exported. Refresh and try again; if it still fails, contact the ledger admin.",
    invalidScope: "Choose a valid export date range and record type.",
    exportFailed: "Export failed. Please try again later.",
    downloadFailed: "Could not create or download the file. Please try again.",
  },
} as const satisfies LocaleMessages["dataExportErrors"];
