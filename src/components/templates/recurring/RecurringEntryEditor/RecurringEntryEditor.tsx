"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, type ComponentProps } from "react";

import { routePaths } from "config/paths";
import type {
  RecurringDueAction,
  RecurringEntryInput,
  RecurringEntryView,
  RecurringHolidayCountry,
  RecurringSchedule,
  RecurringTemplate,
} from "internal/recurring";
import { NewTransactionStepFlow } from "templates/transactions/NewTransactionStepFlow";
import { NewTransactionVisualFrame } from "templates/transactions/NewTransactionVisualFrame";
import type { ActionState } from "types/actions";
import {
  templateFromForm,
  templateToDraft,
} from "utils/recurring/recurringTemplate";
import { defaultRecurringSchedule } from "utils/recurring/recurringScheduleDraft";

import { RecurringScheduleForm } from "./RecurringScheduleForm";

type FlowProps = Omit<
  ComponentProps<typeof NewTransactionStepFlow>,
  | "action"
  | "initialMethod"
  | "offsetEntry"
  | "onClose"
  | "retryDraft"
  | "syncMethodUrl"
>;

export type RecurringEntryEditorProps = {
  defaults: { holidayCountry: RecurringHolidayCountry; today: string };
  deleteAction: (id: string) => Promise<ActionState>;
  /** 编辑时的规则；新增为 null。 */
  entry: RecurringEntryView | null;
  flow: FlowProps;
  previewAction: (schedule: RecurringSchedule) => Promise<string[]>;
  saveAction: (
    id: string | null,
    input: RecurringEntryInput,
  ) => Promise<ActionState>;
};

export type RecurringEntryDraft = {
  dueAction: RecurringDueAction;
  schedule: RecurringSchedule;
  template: RecurringTemplate | null;
};

/**
 * 定期记账新增 / 编辑（#1350）：「记什么」直接用记一笔小票设定（新增时先打开），
 * 保存小票回到「什么时候」设定规则。
 */
export function RecurringEntryEditorTemplate(props: RecurringEntryEditorProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<RecurringEntryDraft>(() =>
    props.entry
      ? {
          dueAction: props.entry.dueAction,
          schedule: props.entry.schedule,
          template: props.entry.template,
        }
      : {
          dueAction: "remind",
          schedule: defaultRecurringSchedule(
            props.defaults.today,
            props.defaults.holidayCountry,
          ),
          template: null,
        },
  );
  const [editingContent, setEditingContent] = useState(!props.entry);
  const template = draft.template;

  const captureAction = useCallback(
    async (_state: ActionState, formData: FormData): Promise<ActionState> => {
      const result = templateFromForm(formData);
      if (!result.ok) return { error: result.error };
      setDraft((current) => ({ ...current, template: result.template }));
      setEditingContent(false);
      return { success: "ok" };
    },
    [],
  );

  if (editingContent || !template) {
    return (
      <NewTransactionVisualFrame fullScreenEntry>
        <NewTransactionStepFlow
          {...props.flow}
          action={captureAction}
          initialMethod={
            template?.type === "transfer" ? "transfer" : "merchant"
          }
          onClose={() => {
            if (template) setEditingContent(false);
            else router.push(routePaths.recurring);
          }}
          retryDraft={
            template
              ? templateToDraft(template, new Date().toISOString())
              : null
          }
          syncMethodUrl={false}
        />
      </NewTransactionVisualFrame>
    );
  }

  return (
    <RecurringScheduleForm
      deleteAction={props.deleteAction}
      draft={{ ...draft, template }}
      entry={props.entry}
      lookups={{
        accounts: props.flow.accountOptions,
        categories: props.flow.categoryOptions,
        merchants: props.flow.merchantOptions,
      }}
      onChange={setDraft}
      onEditContent={() => setEditingContent(true)}
      previewAction={props.previewAction}
      saveAction={props.saveAction}
      today={props.defaults.today}
    />
  );
}
