"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, type ComponentProps } from "react";

import { routePaths } from "config/paths";
import {
  recurringDefaultAutoTime,
  type RecurringEntryInput,
  type RecurringEntryView,
  type RecurringHolidayCountry,
  type RecurringSchedule,
  type RecurringTemplate,
} from "internal/recurring";
import { ReceiptTemplateModeProvider } from "organisms/transactions/ReceiptParts/ReceiptTemplateMode";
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

export type RecurringEntryDraft = Omit<RecurringEntryInput, "template"> & {
  template: RecurringTemplate | null;
};

/**
 * 定期记账新增 / 编辑（#1350）：先显示规则页，「记什么」点开记一笔小票设定（不含日期、照片），
 * 保存小票回到规则页。
 */
export function RecurringEntryEditorTemplate(props: RecurringEntryEditorProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<RecurringEntryDraft>(() =>
    props.entry
      ? {
          autoTime: props.entry.autoTime,
          dueAction: props.entry.dueAction,
          enabled: props.entry.enabled,
          name: props.entry.name,
          schedule: props.entry.schedule,
          template: props.entry.template,
        }
      : {
          autoTime: recurringDefaultAutoTime,
          dueAction: "remind",
          enabled: true,
          name: null,
          schedule: defaultRecurringSchedule(
            props.defaults.today,
            props.defaults.holidayCountry,
          ),
          template: null,
        },
  );
  const [editingContent, setEditingContent] = useState(false);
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

  if (editingContent) {
    return (
      <NewTransactionVisualFrame fullScreenEntry>
        <ReceiptTemplateModeProvider>
          <NewTransactionStepFlow
            {...props.flow}
            action={captureAction}
            initialMethod={
              template?.type === "transfer" ? "transfer" : "merchant"
            }
            onClose={() => setEditingContent(false)}
            retryDraft={
              template
                ? templateToDraft(template, new Date().toISOString())
                : null
            }
            syncMethodUrl={false}
          />
        </ReceiptTemplateModeProvider>
      </NewTransactionVisualFrame>
    );
  }

  return (
    <RecurringScheduleForm
      deleteAction={props.deleteAction}
      draft={draft}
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
