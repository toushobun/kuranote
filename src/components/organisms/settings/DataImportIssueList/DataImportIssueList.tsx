import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { translate } from "i18n/translate";
import { localizeImportSheet } from "internal/dataImport/entity/importLocalization";
import type { GroupedImportIssue } from "utils/groupDataImportIssues";

const issueLimit = 20;

export function DataImportIssueList({
  issues,
}: {
  issues: GroupedImportIssue[];
}) {
  const sections = new Map<string, GroupedImportIssue[]>();
  for (const issue of issues.slice(0, issueLimit)) {
    const title =
      issue.rows.length && issue.sheet
        ? (issue.sheetLabel ?? localizeImportSheet(issue.sheet))
        : translate("dataImportExport.dataImportResult.structuralTitle");
    const section = sections.get(title) ?? [];
    section.push(issue);
    sections.set(title, section);
  }
  return (
    <Stack spacing={1}>
      {[...sections].map(([title, items]) => (
        <Stack key={title} spacing={0.5}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          {items.map((issue, index) => (
            <Typography key={index} variant="body2">
              {issue.rows.length
                ? translate("dataImportExport.dataImportResult.rowIssue", {
                    rows: issue.rows.join("、"),
                    reason: issue.reason,
                  })
                : issue.reason}
            </Typography>
          ))}
        </Stack>
      ))}
      {issues.length > issueLimit ? (
        <Typography color="textSecondary" variant="body2">
          {translate("dataImportExport.dataImportResult.moreIssues", {
            count: String(issues.length - issueLimit),
          })}
        </Typography>
      ) : null}
    </Stack>
  );
}
