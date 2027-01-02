import type { CategoryType } from "internal/category";
import type { ActionState, ServerAction } from "types/actions";
import { translate } from "i18n/translate";

export const categoryTypeOptions = [
  {
    get label() {
      return translate("categoryTypes.categoryTypeOptions.expense.label");
    },
    value: "expense",
  },
  {
    get label() {
      return translate("categoryTypes.categoryTypeOptions.income.label");
    },
    value: "income",
  },
] as const satisfies ReadonlyArray<{
  label: string;
  value: CategoryType;
}>;

export type CategoryAction = ServerAction;

export type CategoryActionState = ActionState & {
  createdCategory?: {
    id: string;
    name: string;
    type: CategoryType;
    parentId: string | null;
    iconName: string;
  };
};

export type CategoryStateAction = (
  previousState: CategoryActionState,
  formData: FormData,
) => Promise<CategoryActionState>;

export type CategoryReorderAction = (
  formData: FormData,
) => Promise<CategoryActionState>;

export type CategoryRecordCountsLoadAction = () => Promise<
  CategoryActionState & { recordCounts?: Record<string, number> }
>;

export type Category = {
  created_at: string;
  icon_name: string | null;
  id: string;
  name: string;
  parent_id: string | null;
  sort_order: number;
  system_key?:
    | "special_income"
    | "refund"
    | "reimbursement"
    | "transfer_fee"
    | "system_expense"
    | "consumption_tax"
    | "discount"
    | null;
  type: CategoryType;
};

export type CategoryTreeItem = Category & {
  children: Category[];
};

export type CategoryParentOption = {
  iconName?: string | null;
  id: string;
  name: string;
  type: CategoryType;
};

export type CategoriesViewData = {
  categories: CategoryTreeItem[];
  parentOptions: CategoryParentOption[];
};
