import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{o as i,r as a}from"./paths-Cn5DhC5u.js";import{F as o,I as s}from"./iframe-20x8QkZv.js";import{n as c,t as l}from"./Stack-CedAN9w3.js";import{n as u,t as d}from"./link-Du4AGLbo.js";import{i as f,n as p,t as ee}from"./transactionStepFlowMessages-CG9I_Ol7.js";import{n as te,r as m,t as h}from"./BackLayerScope-BepwfBQx.js";import{H as ne,t as re}from"./transaction-SbgznDr1.js";import{a as ie,i as ae}from"./transactionAttachmentClient-BfeoZUlj.js";import{n as oe,t as se}from"./ReceiptLongRounded-CcFiDhk3.js";import{a as g,i as ce,n as le,r as ue}from"./ReceiptCreationProvider-Cep8GgAk.js";import{n as _,r as de}from"./transactionStepFlow-BNIJ5Kqf.js";import{a as fe,i as pe,n as me}from"./transactionStepFlowStoryUtils-DIAkZY3w.js";import{o as he,t as ge}from"./receiptStyles-DRHHQixM.js";import{f as _e,p as ve}from"./TransactionLinkCandidatePanel-DNq-1rzg.js";import{n as ye,r as be}from"./EditTransactionDirtyContext-BBVF5hSZ.js";import{a as xe,i as Se,l as Ce,n as we,o as Te,r as Ee,t as De,u as Oe}from"./useReceiptMerchantPicker-DsvZ8gMi.js";import{n as ke,t as v}from"./ReceiptMerchantDrawer-6FfjZouj.js";import{n as y,t as b}from"./useMerchantEntrySuggestions-_OBi4eoB.js";import{a as x,n as S,s as C}from"./transactionReceipt-cwSheEaq.js";import{a as w,i as Ae,n as je,o as Me,r as Ne,t as Pe}from"./NewTransactionVisualFrame-Bns-x5hb.js";function T({initialValues:e,canWriteTransactions:t,transactionItemSpecialStatusEnabled:n}){if(!t||!n||e.type!==`expense`||!e.transactionRecordId)return null;let r=e.items.some(e=>e.specialStatus===`pendingReimbursement`),a=t=>`${i.transactions}/new?${t}From=${encodeURIComponent(e.transactionRecordId)}`;return(0,E.jsxs)(c,{direction:`row`,sx:{...he,justifyContent:`space-around`},children:[(0,E.jsx)(s,{component:u,href:a(`refund`),startIcon:(0,E.jsx)(_e,{}),fullWidth:!0,children:f.refund}),r&&(0,E.jsx)(s,{component:u,href:a(`reimbursement`),startIcon:(0,E.jsx)(se,{}),fullWidth:!0,children:f.reimbursement})]})}var E,Fe=t((()=>{E=r(),d(),o(),l(),ve(),oe(),a(),p(),ge(),T.__docgenInfo={description:``,methods:[],displayName:`TransactionOffsetActions`,props:{initialValues:{required:!0,tsType:{name:`intersection`,raw:`Omit<TransactionFormInitialValues, "type"> & {
  type:
    | TransactionFormInitialValues["type"]
    | "transfer"
    | "balance_adjustment";
}`,elements:[{name:`Omit`,elements:[{name:`signature`,type:`object`,raw:`{
  // 编辑时的记录级乐观锁版本，原样作为隐藏字段提交。
  expectedRecordUpdatedAt?: string;
  items: TransactionFormInitialItem[];
  merchantId: string;
  note: string;
  // 按录入顺序；1 行为单账户（金额由明细推导），≥ 2 行为多账户。
  payments: TransactionPayment[];
  transactionAt: string;
  transactionRecordId?: string;
  type: TransactionType;
}`,signature:{properties:[{key:`expectedRecordUpdatedAt`,value:{name:`string`,required:!1}},{key:`items`,value:{name:`Array`,elements:[{name:`signature`,type:`object`,raw:`{
  amount: string;
  businessNetAmount?: string;
  savedLinkAllocation?: SavedCrossCurrencyAllocation;
  crossCurrencyOffsets?: CrossCurrencyOffsetRow[];
  businessStatus?: TransactionBusinessStatus | null;
  categoryId: string;
  expectedUpdatedAt?: string;
  id?: string;
  refundCandidate?: TransactionRefundCandidate | null;
  reimbursementCandidate?: TransactionRefundCandidate | null;
  refundedAmount?: string;
  // 被其他记录报销核销的金额（编辑时由服务端读取）。
  reimbursementAmount?: string;
  manuallySettled?: boolean;
  remainingOffsetAmount?: string;
  specialStatus?: TransactionSpecialStatus | null;
}`,signature:{properties:[{key:`amount`,value:{name:`string`,required:!0}},{key:`businessNetAmount`,value:{name:`string`,required:!1}},{key:`savedLinkAllocation`,value:{name:`signature`,type:`object`,raw:`{
  actualTargetAmount: string;
  foldedBackAmount: string;
  convertedAmount: string;
  incomeCurrency: string;
  targetCurrency: string;
  rate: number;
  rateDate: string;
}`,signature:{properties:[{key:`actualTargetAmount`,value:{name:`string`,required:!0}},{key:`foldedBackAmount`,value:{name:`string`,required:!0}},{key:`convertedAmount`,value:{name:`string`,required:!0}},{key:`incomeCurrency`,value:{name:`string`,required:!0}},{key:`targetCurrency`,value:{name:`string`,required:!0}},{key:`rate`,value:{name:`number`,required:!0}},{key:`rateDate`,value:{name:`string`,required:!0}}]},required:!1}},{key:`crossCurrencyOffsets`,value:{name:`Array`,elements:[{name:`signature`,type:`object`,raw:`{
  kind: "refund" | "reimbursement";
  incomeAmount: string;
  incomeCurrency: string;
  convertedAmount: string;
  targetCurrency: string;
}`,signature:{properties:[{key:`kind`,value:{name:`union`,raw:`"refund" | "reimbursement"`,elements:[{name:`literal`,value:`"refund"`},{name:`literal`,value:`"reimbursement"`}],required:!0}},{key:`incomeAmount`,value:{name:`string`,required:!0}},{key:`incomeCurrency`,value:{name:`string`,required:!0}},{key:`convertedAmount`,value:{name:`string`,required:!0}},{key:`targetCurrency`,value:{name:`string`,required:!0}}]}}],raw:`CrossCurrencyOffsetRow[]`,required:!1}},{key:`businessStatus`,value:{name:`union`,raw:`TransactionBusinessStatus | null`,elements:[{name:`TransactionBusinessStatus`},{name:`null`}],required:!1}},{key:`categoryId`,value:{name:`string`,required:!0}},{key:`expectedUpdatedAt`,value:{name:`string`,required:!1}},{key:`id`,value:{name:`string`,required:!1}},{key:`refundCandidate`,value:{name:`union`,raw:`TransactionRefundCandidate | null`,elements:[{name:`TransactionRefundCandidate`},{name:`null`}],required:!1}},{key:`reimbursementCandidate`,value:{name:`union`,raw:`TransactionRefundCandidate | null`,elements:[{name:`TransactionRefundCandidate`},{name:`null`}],required:!1}},{key:`refundedAmount`,value:{name:`string`,required:!1}},{key:`reimbursementAmount`,value:{name:`string`,required:!1}},{key:`manuallySettled`,value:{name:`boolean`,required:!1}},{key:`remainingOffsetAmount`,value:{name:`string`,required:!1}},{key:`specialStatus`,value:{name:`union`,raw:`TransactionSpecialStatus | null`,elements:[{name:`TransactionSpecialStatus`},{name:`null`}],required:!1}}]}}],raw:`TransactionFormInitialItem[]`,required:!0}},{key:`merchantId`,value:{name:`string`,required:!0}},{key:`note`,value:{name:`string`,required:!0}},{key:`payments`,value:{name:`Array`,elements:[{name:`TransactionPayment`}],raw:`TransactionPayment[]`,required:!0}},{key:`transactionAt`,value:{name:`string`,required:!0}},{key:`transactionRecordId`,value:{name:`string`,required:!1}},{key:`type`,value:{name:`TransactionType`,required:!0}}]}},{name:`literal`,value:`"type"`}],raw:`Omit<TransactionFormInitialValues, "type">`},{name:`signature`,type:`object`,raw:`{
  type:
    | TransactionFormInitialValues["type"]
    | "transfer"
    | "balance_adjustment";
}`,signature:{properties:[{key:`type`,value:{name:`union`,raw:`| TransactionFormInitialValues["type"]
| "transfer"
| "balance_adjustment"`,elements:[{name:`TransactionType`,raw:`TransactionFormInitialValues["type"]`},{name:`literal`,value:`"transfer"`},{name:`literal`,value:`"balance_adjustment"`}],required:!0}}]}}]},description:``},canWriteTransactions:{required:!0,tsType:{name:`boolean`},description:``},transactionItemSpecialStatusEnabled:{required:!0,tsType:{name:`boolean`},description:``}}}}));function Ie({accountOptions:e,initialValues:t,itemsOptions:n,ledgerId:r,merchantOptions:i,readOnly:a}){let o=Te({accounts:e,merchants:i,itemsOptions:n,initialValues:t}),{suggestions:s,suggestionsMerchantId:c,selectSuggestionMerchant:l}=y({initialMerchantId:a?void 0:t.merchantId||void 0,ledgerId:r}),u=we(d);function d(e){o.form.handleMerchantChange(e.id),l(e)}return{...o,suggestions:c===o.form.selectedMerchantId?s:void 0,merchantPicker:u}}var Le=t((()=>{De(),xe(),b()}));function D(e){let t=e.initialValues.transactionRecordId;if(!t)throw Error(`transactionRecordId is required for edit transaction.`);return(0,O.jsx)(h,{level:m.receiptEditor,children:(0,O.jsx)(w,{action:e.action,canDelete:e.canDelete,deleteAction:e.deleteAction,editRestriction:e.editRestriction,hasLinkedIncomeItems:e.initialValues.items.some(e=>e.businessStatus?.incomeLinkRole!=null),initialLinkedTargets:e.initialValues.items.flatMap(e=>{if(!e.id||!e.businessStatus?.incomeLinkRole)return[];let t=e.businessStatus.incomeLinkRole===`refund`?e.refundCandidate:e.reimbursementCandidate;return t?[{incomeItemId:e.id,kind:e.businessStatus.incomeLinkRole,label:t.categoryName,currency:t.accountCurrency,surplus:e.businessNetAmount??e.amount,targetItemId:t.id}]:[]}),saveFormId:A,transactionRecordId:t,children:t=>(0,O.jsx)(Re,{...e,formAction:t.formAction,saving:t.isPending,saveDisabled:t.saveDisabled,onValidationFailed:t.onValidationFailed})},t)})}function Re({formAction:e,saving:t,saveDisabled:n,onValidationFailed:r,...i}){let a=ue(),o={...i,merchantOptions:g(i.merchantOptions,a?.merchants),accountOptions:g(i.accountOptions,a?.accounts)},s=o.editRestriction!==null,c=Se({ledgerId:o.ledgerId,recordId:o.initialValues.transactionRecordId,readOnly:s}),l=be();(0,k.useEffect)(()=>{l?.(c.touched,`photos`)},[l,c.touched]);async function u(t){await c.prepareForSave(t)&&(0,k.startTransition)(()=>e(t))}let d=Ae(o.accountOptions,o.archivedAccountOptions),f=Ie({accountOptions:d,initialValues:o.initialValues,itemsOptions:{categoryOptions:o.categoryOptions,multiAccountPaymentEnabled:o.multiAccountPaymentEnabled,transactionItemSpecialStatusEnabled:o.transactionItemSpecialStatusEnabled},ledgerId:o.ledgerId,merchantOptions:o.merchantOptions,readOnly:s});return(0,O.jsxs)(O.Fragment,{children:[(0,O.jsx)(`input`,{form:A,name:`sourceType`,readOnly:!0,type:`hidden`,value:o.initialValues.type}),(0,O.jsx)(Ce,{...f.itemsOptions,form:f.form,formId:A,initialValues:o.initialValues,amountItemId:f.amountItemId,onAmountItemChange:f.setAmountItemId,accountOptions:d,suggestions:f.suggestions,action:u,photos:c,onValidationFailed:r,saving:t||c.savingPhotos,saveDisabled:n,submitLabel:ee.saveEdit,onMerchantClick:f.merchantPicker.openPicker,readOnly:s,footer:(0,O.jsx)(T,{initialValues:o.initialValues,canWriteTransactions:o.canWriteTransactions,transactionItemSpecialStatusEnabled:o.transactionItemSpecialStatusEnabled})}),(0,O.jsx)(v,{selectedMerchantId:f.form.selectedMerchantId,picker:f.merchantPicker,merchants:o.merchantOptions,merchantTags:o.merchantTags,frequentMerchants:o.frequentMerchants})]})}var O,k,A,ze=t((()=>{O=r(),k=e(n()),Ee(),ye(),te(),le(),ce(),p(),ke(),Oe(),Fe(),Me(),Ne(),Le(),A=`edit-transaction-receipt-form`,D.__docgenInfo={description:`编辑普通记录（#962）：显示预填的小票，删除按钮在保存下方。`,methods:[],displayName:`EditTransactionReceiptTemplate`,props:{accountOptions:{required:!0,tsType:{name:`Array`,elements:[{name:`TransactionAccountOption`}],raw:`TransactionAccountOption[]`},description:``},action:{required:!0,tsType:{name:`TransactionStateAction`},description:``},archivedAccountOptions:{required:!1,tsType:{name:`Array`,elements:[{name:`TransactionAccountOption`}],raw:`TransactionAccountOption[]`},description:`已归档的付款账户（只读时用来显示账户名称与记录实际币种）。`},canDelete:{required:!0,tsType:{name:`boolean`},description:``},canWriteTransactions:{required:!0,tsType:{name:`boolean`},description:``},categoryOptions:{required:!0,tsType:{name:`Array`,elements:[{name:`TransactionCategoryOption`}],raw:`TransactionCategoryOption[]`},description:``},deleteAction:{required:!0,tsType:{name:`TransactionStateAction`},description:``},editRestriction:{required:!0,tsType:{name:`union`,raw:`TransactionEditRestriction | null`,elements:[{name:`TransactionEditRestriction`},{name:`null`}]},description:`有限制时显示只读小票（没有铅笔、×、保存）。`},frequentMerchants:{required:!0,tsType:{name:`Array`,elements:[{name:`FrequentMerchant`}],raw:`FrequentMerchant[]`},description:``},initialValues:{required:!0,tsType:{name:`TransactionFormInitialValues`},description:``},ledgerId:{required:!0,tsType:{name:`string`},description:``},merchantOptions:{required:!0,tsType:{name:`Array`,elements:[{name:`FlowMerchant`}],raw:`FlowMerchant[]`},description:``},merchantTags:{required:!0,tsType:{name:`Array`,elements:[{name:`MerchantTag`}],raw:`MerchantTag[]`},description:``},multiAccountPaymentEnabled:{required:!0,tsType:{name:`boolean`},description:``},transactionItemSpecialStatusEnabled:{required:!0,tsType:{name:`boolean`},description:``}}}})),j,M,N,P,F,I,L,R,z,B,V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{j=r(),re(),me(),S(),de(),ie(),ze(),je(),{expect:M,mocked:N,userEvent:P,within:F}=__STORYBOOK_MODULE_TEST__,I={items:[{amount:`800`,categoryId:`lunch`,specialStatus:null},{amount:`250`,categoryId:`coffee`,specialStatus:null}],merchantId:`seven`,note:`和同事一起`,payments:[{accountId:`paypay`,amount:null}],transactionAt:`2026-10-29T03:20:10.000Z`,transactionRecordId:`00000000-0000-4000-8000-000000009001`,type:`expense`},L={...I,items:[{amount:`1200`,businessNetAmount:`0`,businessStatus:{incomeLinkRole:null,offsetComposition:{refundAmount:`0`,reimbursementAmount:`1200`},settlementStatus:`reimbursed`},categoryId:`lunch`,expectedUpdatedAt:`2026-10-29T03:21:00.000Z`,id:`00000000-0000-4000-8000-000000008001`,reimbursementAmount:`1200`,specialStatus:`reimbursed`}]},R={title:`Templates/Transactions/EditTransactionReceipt`,component:D,beforeEach(){N(ae).mockResolvedValue([])},decorators:[...fe,pe,e=>(0,j.jsx)(Pe,{children:(0,j.jsx)(e,{})})],args:{accountOptions:_.accounts,action:async()=>({}),canDelete:!0,canWriteTransactions:!0,categoryOptions:x.categoryOptions,deleteAction:async()=>({}),editRestriction:null,frequentMerchants:_.frequentMerchants,initialValues:I,ledgerId:`ledger-1`,merchantOptions:_.merchants,merchantTags:_.merchantTags,multiAccountPaymentEnabled:!0,transactionItemSpecialStatusEnabled:!0},parameters:{viewport:{defaultViewport:`mobile2`}}},z={name:`编辑记账（预填小票）`},B={name:`编辑小票：点击保存后提示未填金额`,args:{initialValues:{...I,items:[{amount:``,categoryId:`lunch`,specialStatus:null}]}},play:async({canvasElement:e})=>{await P.click(F(e).getByRole(`button`,{name:`保存修改`}))}},V={name:`多账户付款`,args:{initialValues:{...I,payments:[{accountId:`paypay`,amount:`700`},{accountId:`cash`,amount:`350`}]}}},H={name:`小票商家抽屉（支持新增商家）`,play:async({canvasElement:e})=>{await P.click(await F(e).findByRole(`button`,{name:`修改商家：7-Eleven`}))}},U={name:`只读详情：他人创建的记录`,args:{canDelete:!1,editRestriction:`permission`}},W={name:`只读详情：账户已归档（可删除）`,args:{accountOptions:_.accounts.filter(e=>e.id!==`paypay`),archivedAccountOptions:_.accounts.filter(e=>e.id===`paypay`),editRestriction:`archivedAccount`}},G={name:`删除仍被子项关联的母项被拒绝`,args:{deleteAction:async()=>({error:`该交易包含已关联的退款 / 报销明细，请先解除关联后再删除。`,errorCode:ne.linkedDeleteForbidden,errorKey:`storybook-linked-delete-forbidden`}),initialValues:L},play:async({canvasElement:e})=>{let t=F(e);await P.click(await t.findByRole(`button`,{name:`删除`})),await P.click(await F(document.body).findByRole(`button`,{name:`删除`})),await F(document.body).findByText(`无法删除已关联明细`)}},K={name:`小票 · 退款 ¥1,980 / 抵消 ¥980 / 倒赚 ¥1,000`,args:{categoryOptions:C.categoryOptions,initialValues:{...I,type:`income`,items:C.items}}},q={name:`编辑支出：退款入口`,args:{canWriteTransactions:!0}},J={name:`编辑支出：退款及报销入口`,args:{canWriteTransactions:!0,initialValues:{...I,items:[{...I.items[0],specialStatus:`pendingReimbursement`}]}}},Y={name:`编辑支出：明细部分抵消，打开手动结清（保存后生效）`,args:{initialValues:{...I,items:[{amount:`100`,businessStatus:{incomeLinkRole:null,offsetComposition:{refundAmount:`30`,reimbursementAmount:`0`},settlementStatus:null},categoryId:`lunch`,id:`00000000-0000-4000-8000-000000008002`,manuallySettled:!1,refundedAmount:`30`,reimbursementAmount:`0`,remainingOffsetAmount:`70`,specialStatus:null}]}},play:async({canvasElement:e})=>{let t=await F(e).findByRole(`switch`,{name:`手动结清`});await P.click(t),await M(t).toBeChecked()}},X={name:`编辑支出：明细已手动结清`,args:{initialValues:{...I,items:[{amount:`100`,businessStatus:{incomeLinkRole:null,offsetComposition:{refundAmount:`30`,reimbursementAmount:`0`},settlementStatus:`reimbursed`},categoryId:`lunch`,id:`00000000-0000-4000-8000-000000008003`,manuallySettled:!0,refundedAmount:`30`,reimbursementAmount:`0`,remainingOffsetAmount:`70`,specialStatus:`reimbursed`}]}}},Z={name:`只读支出：退款入口`,args:{canWriteTransactions:!0,editRestriction:`archivedAccount`}},Q={...J,name:`只读支出：退款及报销入口`,args:{...J.args,editRestriction:`permission`}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "编辑记账（预填小票）"
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "编辑小票：点击保存后提示未填金额",
  args: {
    initialValues: {
      ...initialValues,
      items: [{
        amount: "",
        categoryId: "lunch",
        specialStatus: null
      }]
    }
  },
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: "保存修改"
    }));
  }
}`,...B.parameters?.docs?.source}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "多账户付款",
  args: {
    initialValues: {
      ...initialValues,
      payments: [{
        accountId: "paypay",
        amount: "700"
      }, {
        accountId: "cash",
        amount: "350"
      }]
    }
  }
}`,...V.parameters?.docs?.source}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "小票商家抽屉（支持新增商家）",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(await within(canvasElement).findByRole("button", {
      name: "修改商家：7-Eleven"
    }));
  }
}`,...H.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "只读详情：他人创建的记录",
  args: {
    canDelete: false,
    editRestriction: "permission"
  }
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  name: "只读详情：账户已归档（可删除）",
  args: {
    accountOptions: flowFixture.accounts.filter(account => account.id !== "paypay"),
    archivedAccountOptions: flowFixture.accounts.filter(account => account.id === "paypay"),
    editRestriction: "archivedAccount"
  }
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "删除仍被子项关联的母项被拒绝",
  args: {
    deleteAction: async () => ({
      error: "该交易包含已关联的退款 / 报销明细，请先解除关联后再删除。",
      errorCode: transactionErrorCodes.linkedDeleteForbidden,
      errorKey: "storybook-linked-delete-forbidden"
    }),
    initialValues: reimbursedInitialValues
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", {
      name: "删除"
    }));
    await userEvent.click(await within(document.body).findByRole("button", {
      name: "删除"
    }));
    await within(document.body).findByText("无法删除已关联明细");
  }
}`,...G.parameters?.docs?.source}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  name: "小票 · 退款 ¥1,980 / 抵消 ¥980 / 倒赚 ¥1,000",
  args: {
    categoryOptions: savedRefundReceipt.categoryOptions,
    initialValues: {
      ...initialValues,
      type: "income",
      items: savedRefundReceipt.items
    }
  }
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "编辑支出：退款入口",
  args: {
    canWriteTransactions: true
  }
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "编辑支出：退款及报销入口",
  args: {
    canWriteTransactions: true,
    initialValues: {
      ...initialValues,
      items: [{
        ...initialValues.items[0],
        specialStatus: "pendingReimbursement"
      }]
    }
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "编辑支出：明细部分抵消，打开手动结清（保存后生效）",
  args: {
    initialValues: {
      ...initialValues,
      items: [{
        amount: "100",
        businessStatus: {
          incomeLinkRole: null,
          offsetComposition: {
            refundAmount: "30",
            reimbursementAmount: "0"
          },
          settlementStatus: null
        },
        categoryId: "lunch",
        id: "00000000-0000-4000-8000-000000008002",
        manuallySettled: false,
        refundedAmount: "30",
        reimbursementAmount: "0",
        remainingOffsetAmount: "70",
        specialStatus: null
      }]
    }
  },
  play: async ({
    canvasElement
  }) => {
    const toggle = await within(canvasElement).findByRole("switch", {
      name: "手动结清"
    });
    await userEvent.click(toggle);
    await expect(toggle).toBeChecked();
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "编辑支出：明细已手动结清",
  args: {
    initialValues: {
      ...initialValues,
      items: [{
        amount: "100",
        businessStatus: {
          incomeLinkRole: null,
          offsetComposition: {
            refundAmount: "30",
            reimbursementAmount: "0"
          },
          settlementStatus: "reimbursed"
        },
        categoryId: "lunch",
        id: "00000000-0000-4000-8000-000000008003",
        manuallySettled: true,
        refundedAmount: "30",
        reimbursementAmount: "0",
        remainingOffsetAmount: "70",
        specialStatus: "reimbursed"
      }]
    }
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "只读支出：退款入口",
  args: {
    canWriteTransactions: true,
    editRestriction: "archivedAccount"
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  ...OffsetActionsPending,
  name: "只读支出：退款及报销入口",
  args: {
    ...OffsetActionsPending.args,
    editRestriction: "permission"
  }
}`,...Q.parameters?.docs?.source}}},$=[`Default`,`InvalidAfterSave`,`MultiAccount`,`ChangeMerchant`,`ReadOnlyPermission`,`ReadOnlyArchivedAccount`,`LinkedDeleteForbidden`,`RefundSurplusReceipt1078`,`OffsetActions`,`OffsetActionsPending`,`ManualSettlementPartial`,`ManualSettlementActive`,`ReadOnlyOffsetActions`,`ReadOnlyOffsetActionsPending`]}))();export{H as ChangeMerchant,z as Default,B as InvalidAfterSave,G as LinkedDeleteForbidden,X as ManualSettlementActive,Y as ManualSettlementPartial,V as MultiAccount,q as OffsetActions,J as OffsetActionsPending,W as ReadOnlyArchivedAccount,Z as ReadOnlyOffsetActions,Q as ReadOnlyOffsetActionsPending,U as ReadOnlyPermission,K as RefundSurplusReceipt1078,$ as __namedExportsOrder,R as default};