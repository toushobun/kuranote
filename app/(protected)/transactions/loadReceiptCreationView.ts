import { canManageMasterData } from "internal/ledger";
import { createCategory } from "internal/category/adapter/next/actions";
import { createRequestContainer } from "internal/container";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { loadAccountCreateView } from "internal/account/adapter/next/loadAccountsView";
import { createAccount } from "internal/account/adapter/next/actions";
import { loadMerchantCreateView } from "internal/merchant/adapter/next/loadMerchantEditorViews";
import {
  createMerchant,
  fetchMerchantIcon,
} from "internal/merchant/adapter/next/actions";

/** 小票只为管理成员加载新增表单；复用独立新增页的权限与读取入口。 */
export async function loadReceiptCreationView() {
  const { currentLedger: ledger, userId } = await requireCurrentUserAndLedger();
  if (!canManageMasterData(ledger.currentUserRole)) return null;
  const dependencies = await createServerRequestDependencies();
  const container = createRequestContainer(dependencies);
  const [merchant, account, category] = await Promise.all([
    loadMerchantCreateView(),
    loadAccountCreateView(),
    container.category.service.getCategoriesView({
      ledgerId: ledger.id,
      userId,
    }),
  ]);
  return {
    merchant: {
      ...merchant,
      createMerchantAction: createMerchant,
      fetchIconAction: fetchMerchantIcon,
    },
    account: { ...account, createAccountAction: createAccount },
    category: {
      parentOptions: category.parentOptions,
      createCategoryAction: createCategory,
    },
  };
}
