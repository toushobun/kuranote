import type { LocaleMessages } from "../../localeMessagesType";

export const activityLogErrors = {
  activityLogError: {
    loadFailed: "Could not load the activity log. Please try again later.",
    notFound: "This activity entry was not found.",
    undoDone: "This action has already been undone.",
    undoExpired: "More than 7 days have passed; it can no longer be undone.",
    undoFailed: "Could not undo. Please try again later.",
    undoForbidden: "You do not have permission to undo this action.",
    undoUnavailable:
      "Related records were changed afterwards, so this cannot be undone.",
  },
} as const satisfies LocaleMessages["activityLogErrors"];
