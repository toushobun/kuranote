import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,r as a}from"./translate-C6UGWMH3.js";import{n as o,t as s}from"./Button-BQfBXm2g.js";import{S as c,l}from"./paths-wy7nb67I.js";import{n as u,t as d}from"./Stack-3DUK6jHs.js";import{n as f,t as p}from"./link-Du4AGLbo.js";import{n as ee,r as te,t as m}from"./BackLayerScope-BS2r8E6D.js";import{t as ne}from"./transaction-m63xLLCC.js";import{T as re}from"./schema-BDC5ADdG.js";import{a as ie,i as ae}from"./transactionAttachmentClient-DzY0g7tB.js";import{n as oe,t as se}from"./ReceiptLongRounded-BuZlYWWG.js";import{n as ce,t as le}from"./UndoRounded-DAKimc0S.js";import{a as h,i as ue,n as de,r as fe}from"./ReceiptCreationProvider-Cicp4hCC.js";import{n as g,r as pe}from"./transactionStepFlow-BihxOcoX.js";import{a as me,i as he,n as ge}from"./transactionStepFlowStoryUtils-qf3nk7lo.js";import{o as _e,t as ve}from"./receiptStyles-UetFWeeD.js";import{i as ye,n as be,r as xe,t as Se}from"./transactionRecordMeta-BBzmXa0n.js";import{n as Ce,r as we}from"./EditTransactionDirtyContext-3V8e9Nzz.js";import{a as Te,i as Ee,l as De,n as Oe,o as ke,r as Ae,t as _,u as v}from"./useReceiptMerchantPicker-A6ZeiD4r.js";import{n as y,t as b}from"./ReceiptMerchantDrawer-BgWWczsx.js";import{n as x,t as S}from"./useMerchantEntrySuggestions-Dmf29b-H.js";import{l as C,n as je,o as w}from"./transactionReceipt-ViLZLql3.js";import{a as Me,i as Ne,n as Pe,o as Fe,r as Ie,t as Le}from"./NewTransactionVisualFrame-H6iVhQlE.js";function T({initialValues:e,canWriteTransactions:t,transactionItemSpecialStatusEnabled:n}){if(!t||!n||e.type!==`expense`||!e.transactionRecordId)return null;let r=e.items.some(e=>e.specialStatus===`pendingReimbursement`),i=t=>`${c.transactions}/new?${t}From=${encodeURIComponent(e.transactionRecordId)}`;return(0,E.jsxs)(u,{direction:`row`,sx:{..._e,justifyContent:`space-around`},children:[(0,E.jsx)(o,{component:f,href:i(`refund`),startIcon:(0,E.jsx)(le,{}),fullWidth:!0,children:a(`transactionStepFlow.offsetEntry.refund`)}),r&&(0,E.jsx)(o,{component:f,href:i(`reimbursement`),startIcon:(0,E.jsx)(se,{}),fullWidth:!0,children:a(`transactionStepFlow.offsetEntry.reimbursement`)})]})}var E,Re=t((()=>{E=r(),p(),s(),d(),ce(),oe(),l(),i(),ve(),T.__docgenInfo={description:``,methods:[],displayName:`TransactionOffsetActions`,props:{initialValues:{required:!0,tsType:{name:`intersection`,raw:`Omit<TransactionFormInitialValues, "type"> & {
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
  /** 明细备注（如拍照识别出的商品名）；没有时省略。 */
  note?: string;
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
}`,signature:{properties:[{key:`kind`,value:{name:`union`,raw:`"refund" | "reimbursement"`,elements:[{name:`literal`,value:`"refund"`},{name:`literal`,value:`"reimbursement"`}],required:!0}},{key:`incomeAmount`,value:{name:`string`,required:!0}},{key:`incomeCurrency`,value:{name:`string`,required:!0}},{key:`convertedAmount`,value:{name:`string`,required:!0}},{key:`targetCurrency`,value:{name:`string`,required:!0}}]}}],raw:`CrossCurrencyOffsetRow[]`,required:!1}},{key:`businessStatus`,value:{name:`union`,raw:`TransactionBusinessStatus | null`,elements:[{name:`TransactionBusinessStatus`},{name:`null`}],required:!1}},{key:`categoryId`,value:{name:`string`,required:!0}},{key:`expectedUpdatedAt`,value:{name:`string`,required:!1}},{key:`id`,value:{name:`string`,required:!1}},{key:`refundCandidate`,value:{name:`union`,raw:`TransactionRefundCandidate | null`,elements:[{name:`TransactionRefundCandidate`},{name:`null`}],required:!1}},{key:`reimbursementCandidate`,value:{name:`union`,raw:`TransactionRefundCandidate | null`,elements:[{name:`TransactionRefundCandidate`},{name:`null`}],required:!1}},{key:`refundedAmount`,value:{name:`string`,required:!1}},{key:`reimbursementAmount`,value:{name:`string`,required:!1}},{key:`manuallySettled`,value:{name:`boolean`,required:!1}},{key:`note`,value:{name:`string`,required:!1},description:`明细备注（如拍照识别出的商品名）；没有时省略。`},{key:`remainingOffsetAmount`,value:{name:`string`,required:!1}},{key:`specialStatus`,value:{name:`union`,raw:`TransactionSpecialStatus | null`,elements:[{name:`TransactionSpecialStatus`},{name:`null`}],required:!1}}]}}],raw:`TransactionFormInitialItem[]`,required:!0}},{key:`merchantId`,value:{name:`string`,required:!0}},{key:`note`,value:{name:`string`,required:!0}},{key:`payments`,value:{name:`Array`,elements:[{name:`TransactionPayment`}],raw:`TransactionPayment[]`,required:!0}},{key:`transactionAt`,value:{name:`string`,required:!0}},{key:`transactionRecordId`,value:{name:`string`,required:!1}},{key:`type`,value:{name:`TransactionType`,required:!0}}]}},{name:`literal`,value:`"type"`}],raw:`Omit<TransactionFormInitialValues, "type">`},{name:`signature`,type:`object`,raw:`{
  type:
    | TransactionFormInitialValues["type"]
    | "transfer"
    | "balance_adjustment";
}`,signature:{properties:[{key:`type`,value:{name:`union`,raw:`| TransactionFormInitialValues["type"]
| "transfer"
| "balance_adjustment"`,elements:[{name:`TransactionType`,raw:`TransactionFormInitialValues["type"]`},{name:`literal`,value:`"transfer"`},{name:`literal`,value:`"balance_adjustment"`}],required:!0}}]}}]},description:``},canWriteTransactions:{required:!0,tsType:{name:`boolean`},description:``},transactionItemSpecialStatusEnabled:{required:!0,tsType:{name:`boolean`},description:``}}}}));function ze({accountOptions:e,initialValues:t,itemsOptions:n,ledgerId:r,merchantOptions:i,readOnly:a}){let o=ke({accounts:e,merchants:i,itemsOptions:n,initialValues:t}),{suggestions:s,suggestionsMerchantId:c,selectSuggestionMerchant:l}=x({initialMerchantId:a?void 0:t.merchantId||void 0,ledgerId:r}),u=Oe(d);function d(e){o.form.handleMerchantChange(e.id),l(e)}return{...o,suggestions:c===o.form.selectedMerchantId?s:void 0,merchantPicker:u}}var Be=t((()=>{_(),Te(),S()}));function D(e){let t=e.initialValues.transactionRecordId;if(!t)throw Error(`transactionRecordId is required for edit transaction.`);return(0,O.jsx)(m,{level:te.receiptEditor,children:(0,O.jsx)(Me,{action:e.action,canDelete:e.canDelete,deleteAction:e.deleteAction,editRestriction:e.editRestriction,hasLinkedIncomeItems:e.initialValues.items.some(e=>e.businessStatus?.incomeLinkRole!=null),saveFormId:A,transactionRecordId:t,children:t=>(0,O.jsx)(Ve,{...e,formAction:t.formAction,saving:t.isPending,saveDisabled:t.saveDisabled,onValidationFailed:t.onValidationFailed})},t)})}function Ve({formAction:e,saving:t,saveDisabled:n,onValidationFailed:r,...i}){let o=fe(),s={...i,merchantOptions:h(i.merchantOptions,o?.merchants),accountOptions:h(i.accountOptions,o?.accounts)},c=s.editRestriction!==null,l=Ee({ledgerId:s.ledgerId,recordId:s.attachmentCount>0?s.initialValues.transactionRecordId:void 0,readOnly:c}),u=we();(0,k.useEffect)(()=>{u?.(l.touched,`photos`)},[u,l.touched]);async function d(t){await l.prepareForSave(t)&&(0,k.startTransition)(()=>e(t))}let f=Ne(s.accountOptions,s.archivedAccountOptions),p=ze({accountOptions:f,initialValues:s.initialValues,itemsOptions:{categoryOptions:s.categoryOptions,multiAccountPaymentEnabled:s.multiAccountPaymentEnabled,transactionItemSpecialStatusEnabled:s.transactionItemSpecialStatusEnabled},ledgerId:s.ledgerId,merchantOptions:s.merchantOptions,readOnly:c});return(0,O.jsxs)(O.Fragment,{children:[(0,O.jsx)(`input`,{form:A,name:`sourceType`,readOnly:!0,type:`hidden`,value:s.initialValues.type}),(0,O.jsx)(De,{...p.itemsOptions,form:p.form,formId:A,initialValues:s.initialValues,amountItemId:p.amountItemId,onAmountItemChange:p.setAmountItemId,accountOptions:f,suggestions:p.suggestions,action:d,photos:l,onValidationFailed:r,saving:t||l.savingPhotos,saveDisabled:n,submitLabel:a(`transactionStepFlow.flow.saveEdit`),onMerchantClick:p.merchantPicker.openPicker,readOnly:c,footer:(0,O.jsxs)(O.Fragment,{children:[(0,O.jsx)(T,{initialValues:s.initialValues,canWriteTransactions:s.canWriteTransactions,transactionItemSpecialStatusEnabled:s.transactionItemSpecialStatusEnabled}),(0,O.jsx)(xe,{meta:s.recordMeta})]})}),(0,O.jsx)(b,{selectedMerchantId:p.form.selectedMerchantId,picker:p.merchantPicker,merchants:s.merchantOptions,merchantTags:s.merchantTags,frequentMerchants:s.frequentMerchants})]})}var O,k,A,He=t((()=>{O=r(),k=e(n()),Ae(),Ce(),ee(),de(),ue(),i(),ye(),y(),v(),Re(),Fe(),Ie(),Be(),A=`edit-transaction-receipt-form`,D.__docgenInfo={description:`编辑普通记录（#962）：显示预填的小票，删除按钮在保存下方。`,methods:[],displayName:`EditTransactionReceiptTemplate`,props:{accountOptions:{required:!0,tsType:{name:`Array`,elements:[{name:`TransactionAccountOption`}],raw:`TransactionAccountOption[]`},description:``},action:{required:!0,tsType:{name:`TransactionStateAction`},description:``},archivedAccountOptions:{required:!1,tsType:{name:`Array`,elements:[{name:`TransactionAccountOption`}],raw:`TransactionAccountOption[]`},description:`已归档的付款账户（只读时用来显示账户名称与记录实际币种）。`},attachmentCount:{required:!0,tsType:{name:`number`},description:`已保存的小票照片张数；为 0 时不读取照片、不显示「照片读取中」。`},canDelete:{required:!0,tsType:{name:`boolean`},description:``},canWriteTransactions:{required:!0,tsType:{name:`boolean`},description:``},categoryOptions:{required:!0,tsType:{name:`Array`,elements:[{name:`TransactionCategoryOption`}],raw:`TransactionCategoryOption[]`},description:``},deleteAction:{required:!0,tsType:{name:`TransactionStateAction`},description:``},editRestriction:{required:!0,tsType:{name:`union`,raw:`TransactionEditRestriction | null`,elements:[{name:`TransactionEditRestriction`},{name:`null`}]},description:`有限制时显示只读小票（没有铅笔、×、保存）。`},frequentMerchants:{required:!0,tsType:{name:`Array`,elements:[{name:`FrequentMerchant`}],raw:`FrequentMerchant[]`},description:``},initialValues:{required:!0,tsType:{name:`TransactionFormInitialValues`},description:``},ledgerId:{required:!0,tsType:{name:`string`},description:``},merchantOptions:{required:!0,tsType:{name:`Array`,elements:[{name:`FlowMerchant`}],raw:`FlowMerchant[]`},description:``},merchantTags:{required:!0,tsType:{name:`Array`,elements:[{name:`MerchantTag`}],raw:`MerchantTag[]`},description:``},multiAccountPaymentEnabled:{required:!0,tsType:{name:`boolean`},description:``},recordMeta:{required:!0,tsType:{name:`TransactionRecordMeta`},description:``},transactionItemSpecialStatusEnabled:{required:!0,tsType:{name:`boolean`},description:``}}}})),j,M,N,P,F,I,L,R,z,B,V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{j=r(),ne(),ge(),je(),pe(),ie(),He(),Pe(),Se(),{expect:M,mocked:N,userEvent:P,within:F}=__STORYBOOK_MODULE_TEST__,I={items:[{amount:`800`,categoryId:`lunch`,specialStatus:null},{amount:`250`,categoryId:`coffee`,specialStatus:null}],merchantId:`seven`,note:`和同事一起`,payments:[{accountId:`paypay`,amount:null}],transactionAt:`2026-10-29T03:20:10.000Z`,transactionRecordId:`00000000-0000-4000-8000-000000009001`,type:`expense`},L={...I,items:[{amount:`1200`,businessNetAmount:`0`,businessStatus:{incomeLinkRole:null,offsetComposition:{refundAmount:`0`,reimbursementAmount:`1200`},settlementStatus:`reimbursed`},categoryId:`lunch`,expectedUpdatedAt:`2026-10-29T03:21:00.000Z`,id:`00000000-0000-4000-8000-000000008001`,reimbursementAmount:`1200`,specialStatus:`reimbursed`}]},R={title:`Templates/Transactions/EditTransactionReceipt`,component:D,beforeEach(){N(ae).mockResolvedValue([])},decorators:[...me,he,e=>(0,j.jsx)(Le,{children:(0,j.jsx)(e,{})})],args:{accountOptions:g.accounts,action:async()=>({}),attachmentCount:0,canDelete:!0,canWriteTransactions:!0,categoryOptions:w.categoryOptions,deleteAction:async()=>({}),editRestriction:null,frequentMerchants:g.frequentMerchants,initialValues:I,ledgerId:`ledger-1`,merchantOptions:g.merchants,merchantTags:g.merchantTags,multiAccountPaymentEnabled:!0,recordMeta:be,transactionItemSpecialStatusEnabled:!0},parameters:{viewport:{defaultViewport:`mobile2`}}},z={name:`编辑记账（预填小票）`},B={name:`编辑小票：点击保存后提示未填金额`,args:{initialValues:{...I,items:[{amount:``,categoryId:`lunch`,specialStatus:null}]}},play:async({canvasElement:e})=>{await P.click(F(e).getByRole(`button`,{name:`保存修改`}))}},V={name:`多账户付款`,args:{initialValues:{...I,payments:[{accountId:`paypay`,amount:`700`},{accountId:`cash`,amount:`350`}]}}},H={name:`小票商家抽屉（支持新增商家）`,play:async({canvasElement:e})=>{await P.click(await F(e).findByRole(`button`,{name:`修改商家：7-Eleven`}))}},U={name:`只读详情：他人创建的记录`,args:{canDelete:!1,editRestriction:`permission`}},W={name:`只读详情：账户已归档（可删除）`,args:{accountOptions:g.accounts.filter(e=>e.id!==`paypay`),archivedAccountOptions:g.accounts.filter(e=>e.id===`paypay`),editRestriction:`archivedAccount`}},G={name:`删除仍被子项关联的母项被拒绝`,args:{deleteAction:async()=>({error:`该交易包含已关联的退款 / 报销明细，请先解除关联后再删除。`,errorCode:re.linkedDeleteForbidden,errorKey:`storybook-linked-delete-forbidden`}),initialValues:L},play:async({canvasElement:e})=>{let t=F(e);await P.click(await t.findByRole(`button`,{name:`删除`})),await P.click(await F(document.body).findByRole(`button`,{name:`删除`})),await F(document.body).findByText(`无法删除已关联明细`)}},K={name:`小票 · 退款 ¥1,980 / 抵消 ¥980 / 倒赚 ¥1,000`,args:{categoryOptions:C.categoryOptions,initialValues:{...I,type:`income`,items:C.items}}},q={name:`编辑支出：退款入口`,args:{canWriteTransactions:!0}},J={name:`编辑支出：退款及报销入口`,args:{canWriteTransactions:!0,initialValues:{...I,items:[{...I.items[0],specialStatus:`pendingReimbursement`}]}}},Y={name:`编辑支出：明细部分抵消，打开手动结清（保存后生效）`,args:{initialValues:{...I,items:[{amount:`100`,businessStatus:{incomeLinkRole:null,offsetComposition:{refundAmount:`30`,reimbursementAmount:`0`},settlementStatus:null},categoryId:`lunch`,id:`00000000-0000-4000-8000-000000008002`,manuallySettled:!1,refundedAmount:`30`,reimbursementAmount:`0`,remainingOffsetAmount:`70`,specialStatus:null}]}},play:async({canvasElement:e})=>{let t=await F(e).findByRole(`switch`,{name:`手动结清`});await P.click(t),await M(t).toBeChecked()}},X={name:`编辑支出：明细已手动结清`,args:{initialValues:{...I,items:[{amount:`100`,businessStatus:{incomeLinkRole:null,offsetComposition:{refundAmount:`30`,reimbursementAmount:`0`},settlementStatus:`reimbursed`},categoryId:`lunch`,id:`00000000-0000-4000-8000-000000008003`,manuallySettled:!0,refundedAmount:`30`,reimbursementAmount:`0`,remainingOffsetAmount:`70`,specialStatus:`reimbursed`}]}}},Z={name:`只读支出：退款入口`,args:{canWriteTransactions:!0,editRestriction:`archivedAccount`}},Q={...J,name:`只读支出：退款及报销入口`,args:{...J.args,editRestriction:`permission`}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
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