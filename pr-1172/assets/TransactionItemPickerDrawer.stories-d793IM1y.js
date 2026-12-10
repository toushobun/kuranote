import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{a as i,t as a}from"./transaction-D34JD-T5.js";import{r as o,t as s}from"./CategoryForm-D9eg5nJM.js";import{a as c,n as l}from"./transactionStepFlowStoryUtils-FnODlBsR.js";import{n as u,t as d}from"./TransactionItemPickerDrawer-L7uSVJ5d.js";import{c as f,i as p,l as m,n as h,o as g,r as _,t as v}from"./transactionLinkCandidateFixtures-DFmaeP3J.js";var y,b,x,S,C,w,T,E,D,O,k,A,j,M,N,P,F,I,L,R,z,B,V,H,U,W,G,K,q;t((()=>{y=r(),a(),b=e(n()),h(),o(),l(),u(),{expect:x,userEvent:S,within:C}=__STORYBOOK_MODULE_TEST__,w=[{id:`expense-gift`,name:`份子钱`,parentId:`expense-social`,parentName:`人情`,type:`expense`},{id:`expense-tip`,name:`小费`,parentId:`expense-social`,parentName:`人情`,type:`expense`},{id:`expense-game`,name:`游戏`,parentId:`expense-fun`,parentName:`玩耍`,type:`expense`},{id:`income-salary`,name:`工资收入`,parentId:`income-fixed`,parentName:`固定收入`,type:`income`}],T=[{categories:w.slice(0,2),id:`expense-social`,name:`人情`},{categories:w.slice(2,3),id:`expense-fun`,name:`玩耍`},{categories:w.slice(3),id:`income-fixed`,name:`固定收入`}],E={title:`Organisms/Transactions/TransactionItemPickerDrawer`,component:d,args:{merchantId:`amazon`,merchantName:`Amazon`,loadRefundPageAction:_,loadReimbursementPageAction:g,categoryGroups:T,filteredCategoryOptions:w,onCategoryToggle:()=>void 0,onClose:()=>void 0,onGroupSelect:()=>void 0,onPickerAdd:()=>!0,onRemoveItem:()=>void 0,onSpecialStatusChange:()=>void 0,open:!0,pickerAmount:`1280`,pickerCategoryId:`expense-tip`,pickerErrors:{},selectedAccountCurrency:`JPY`,selectedCategoryGroup:T[0],pickerSpecialStatus:`pendingReimbursement`,specialStatusEnabled:!0},render:function(e){let[t,n]=(0,b.useState)(e.pickerMode??`expense`),[r,a]=(0,b.useState)(e.pickerRefundCandidate??e.pickerReimbursementCandidate??null),[o,s]=(0,b.useState)(e.pickerAmount);return(0,y.jsx)(d,{...e,pickerMode:t,onPickerModeChange:e=>{n(e),a(null)},pickerRefundCandidate:r,pickerReimbursementCandidate:r,pickerAmount:o,onPickerAmountChange:s,onRefundItemChange:e=>{a(e),s(e?i(e):``)},onReimbursementItemChange:e=>{a(e),s(e?i(e):``)}})},parameters:{layout:`fullscreen`}},D={name:`历史商家优先 · 已添加原支出锁定`,args:{pickerMode:`refund`,loadRefundPageAction:async e=>({...await _(e),items:e.settled?[]:[f,...v.slice(0,3)],historyMerchantIds:[f.merchantId??``]}),lockedLinkAmounts:new Map([[f.id,`750`]])}},O={name:`选择分类`},k={name:`多账户支出：收入分类不可选`,args:{disabledCategoryType:`income`,pickerSpecialStatus:null}},A={name:`多账户收入：支出分类不可选`,args:{disabledCategoryType:`expense`,pickerCategoryId:`system-refund`,pickerMode:`refund`,pickerSpecialStatus:null}},j={name:`跨币种报销 · 84 CNY 折 2000 JPY · 倒赚 0.01 CNY`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:{...m,amount:`2000`,refundedAmount:`0`,remainingRefundableAmount:`2000`,accountCurrency:`JPY`},selectedAccountCurrency:`CNY`,pickerAmount:`84.00`,pickerLinkRate:{rate:23.8124,rateDate:`2026-11-20`},pickerRateMissing:!1},play:async({canvasElement:e})=>{let t=C(e.ownerDocument.body);await x(await t.findByText(/按 11\/20 汇率/)).toBeVisible(),await x(await t.findByText(/0.01 CNY 算作收入/)).toBeVisible()}},M={name:`退款 · 商家三笔支出 · 未选`,args:{pickerMode:`refund`}},N={name:`退款 · 未选收款账户可先选原支出`,args:{pickerMode:`refund`,pickerAmount:``,selectedAccountCurrency:void 0}},P={name:`退款 · 回退全部`,args:{pickerMode:`refund`,loadRefundPageAction:p}},F={name:`报销 · 已选且金额已填`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:m,pickerAmount:`3280`}},I={name:`收入`,args:{pickerMode:`income`,pickerCategoryId:`income-salary`,selectedCategoryGroup:T[2]}},L={name:`特殊状态关闭`,args:{specialStatusEnabled:!1}},R={name:`多账户 · 禁用收入退款报销`,args:{multiAccount:!0}},z={name:`编辑 · 已关联原支出不在首页`,args:{pickerMode:`refund`,pickerModeLocked:!0,editingItemId:1,pickerRefundCandidate:f,pickerAmount:`3280`}},B={name:`退款 · 部分退款自动填剩余`,args:{pickerMode:`refund`,pickerRefundCandidate:{...m,id:`partially-settled`,amount:`5000`,refundedAmount:`2000`,remainingRefundableAmount:`3000`},pickerAmount:`3000`}},V={name:`退款 · 已全额退款显示零金额`,args:{pickerMode:`refund`,pickerRefundCandidate:{...m,id:`fully-settled`,refundedAmount:`3280`,remainingRefundableAmount:`0`},pickerAmount:``}},H={...v[2],refundedAmount:`1080`,remainingRefundableAmount:`500`},U={name:`退款 · 剩余 ¥500 / 输入 ¥1,200 / 超额 ¥700`,args:{pickerMode:`refund`,pickerRefundCandidate:H,pickerAmount:`1200`,loadRefundPageAction:async e=>{let t=await _(e);return{...t,items:t.items.map(e=>e.id===H.id?H:e)}}}},W={name:`报销 · 原支出已抵完，后续计入收入`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:{...m,remainingRefundableAmount:`0`},pickerAmount:``}},G={name:`搜索分类只保留匹配分段`,play:async({canvasElement:e})=>{let t=C(e.ownerDocument.body);await S.type(await t.findByRole(`textbox`,{name:`搜索小分类`}),`游戏`)}},K={name:`新增小分类弹层（预填上级）`,decorators:c,render:function(e){let t=[{id:`expense-social`,name:`人情`,type:`expense`},{id:`expense-fun`,name:`玩耍`,type:`expense`}],[n,r]=(0,b.useState)(null);return(0,y.jsxs)(y.Fragment,{children:[(0,y.jsx)(d,{...e,categoryParentOptions:t,onAddCategory:e=>r(e)}),n&&(0,y.jsx)(s,{open:!0,onClose:()=>r(null),parentOptions:t,initialParent:n,createCategoryAction:async()=>{}})]})},play:async({canvasElement:e})=>{let t=C(e.ownerDocument.body);await S.click(C(await t.findByRole(`group`,{name:`人情`})).getByRole(`button`,{name:`新增分类`}))}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "历史商家优先 · 已添加原支出锁定",
  args: {
    pickerMode: "refund",
    loadRefundPageAction: async input => ({
      ...(await loadCandidatePage(input)),
      items: input.settled ? [] : [offPageCandidate, ...candidateItems.slice(0, 3)],
      historyMerchantIds: [offPageCandidate.merchantId ?? ""]
    }),
    lockedLinkAmounts: new Map([[offPageCandidate.id, "750"]])
  }
}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: "选择分类"
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "多账户支出：收入分类不可选",
  args: {
    disabledCategoryType: "income",
    pickerSpecialStatus: null
  }
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: "多账户收入：支出分类不可选",
  args: {
    disabledCategoryType: "expense",
    pickerCategoryId: "system-refund",
    pickerMode: "refund",
    pickerSpecialStatus: null
  }
}`,...A.parameters?.docs?.source}}},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  name: "跨币种报销 · 84 CNY 折 2000 JPY · 倒赚 0.01 CNY",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: {
      ...selectedCandidate,
      amount: "2000",
      refundedAmount: "0",
      remainingRefundableAmount: "2000",
      accountCurrency: "JPY"
    },
    selectedAccountCurrency: "CNY",
    pickerAmount: "84.00",
    pickerLinkRate: {
      rate: 23.8124,
      rateDate: "2026-11-20"
    },
    pickerRateMissing: false
  },
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText(/按 11\\/20 汇率/)).toBeVisible();
    await expect(await body.findByText(/0.01 CNY 算作收入/)).toBeVisible();
  }
}`,...j.parameters?.docs?.source}}},M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  name: "退款 · 商家三笔支出 · 未选",
  args: {
    pickerMode: "refund"
  }
}`,...M.parameters?.docs?.source}}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  name: "退款 · 未选收款账户可先选原支出",
  args: {
    pickerMode: "refund",
    pickerAmount: "",
    selectedAccountCurrency: undefined
  }
}`,...N.parameters?.docs?.source}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  name: "退款 · 回退全部",
  args: {
    pickerMode: "refund",
    loadRefundPageAction: loadMerchantPriorityPage
  }
}`,...P.parameters?.docs?.source}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  name: "报销 · 已选且金额已填",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: selectedCandidate,
    pickerAmount: "3280"
  }
}`,...F.parameters?.docs?.source}}},I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  name: "收入",
  args: {
    pickerMode: "income",
    pickerCategoryId: "income-salary",
    selectedCategoryGroup: categoryGroups[2]
  }
}`,...I.parameters?.docs?.source}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "特殊状态关闭",
  args: {
    specialStatusEnabled: false
  }
}`,...L.parameters?.docs?.source}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "多账户 · 禁用收入退款报销",
  args: {
    multiAccount: true
  }
}`,...R.parameters?.docs?.source}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "编辑 · 已关联原支出不在首页",
  args: {
    pickerMode: "refund",
    pickerModeLocked: true,
    editingItemId: 1,
    pickerRefundCandidate: offPageCandidate,
    pickerAmount: "3280"
  }
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "退款 · 部分退款自动填剩余",
  args: {
    pickerMode: "refund",
    pickerRefundCandidate: {
      ...selectedCandidate,
      id: "partially-settled",
      amount: "5000",
      refundedAmount: "2000",
      remainingRefundableAmount: "3000"
    },
    pickerAmount: "3000"
  }
}`,...B.parameters?.docs?.source}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "退款 · 已全额退款显示零金额",
  args: {
    pickerMode: "refund",
    pickerRefundCandidate: {
      ...selectedCandidate,
      id: "fully-settled",
      refundedAmount: "3280",
      remainingRefundableAmount: "0"
    },
    pickerAmount: ""
  }
}`,...V.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "退款 · 剩余 ¥500 / 输入 ¥1,200 / 超额 ¥700",
  args: {
    pickerMode: "refund",
    pickerRefundCandidate: partiallyRefundedStorageBox,
    pickerAmount: "1200",
    loadRefundPageAction: async input => {
      const page = await loadCandidatePage(input);
      return {
        ...page,
        items: page.items.map(item => item.id === partiallyRefundedStorageBox.id ? partiallyRefundedStorageBox : item)
      };
    }
  }
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  name: "报销 · 原支出已抵完，后续计入收入",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: {
      ...selectedCandidate,
      remainingRefundableAmount: "0"
    },
    pickerAmount: ""
  }
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "搜索分类只保留匹配分段",
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByRole("textbox", {
      name: "搜索小分类"
    }), "游戏");
  }
}`,...G.parameters?.docs?.source}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  name: "新增小分类弹层（预填上级）",
  decorators: transactionEntryStoryDecorators,
  render: function Render(args) {
    const parents: CategoryParentOption[] = [{
      id: "expense-social",
      name: "人情",
      type: "expense"
    }, {
      id: "expense-fun",
      name: "玩耍",
      type: "expense"
    }];
    const [parent, setParent] = useState<CategoryParentOption | null>(null);
    return <>
        <TransactionItemPickerDrawer {...args} categoryParentOptions={parents} onAddCategory={next => setParent(next)} />
        {parent && <CategoryCreateDialog open onClose={() => setParent(null)} parentOptions={parents} initialParent={parent} createCategoryAction={async () => {}} />}
      </>;
  },
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(within(await body.findByRole("group", {
      name: "人情"
    })).getByRole("button", {
      name: "新增分类"
    }));
  }
}`,...K.parameters?.docs?.source}}},q=[`MerchantHistoryAndLockedCandidate`,`Default`,`IncomeCategoriesDisabled`,`ExpenseCategoriesDisabled`,`CrossCurrencyReimbursement1147`,`Refund`,`RefundWithoutAccount`,`RefundFallback`,`Reimbursement`,`Income`,`SpecialStatusOff`,`MultiAccount`,`EditOffPageSelection`,`RefundPartiallySettled`,`RefundFullySettled`,`RefundWithSurplus1078`,`ReimbursementFullySettled1078`,`SearchCategories`,`CreateCategory`]}))();export{K as CreateCategory,j as CrossCurrencyReimbursement1147,O as Default,z as EditOffPageSelection,A as ExpenseCategoriesDisabled,I as Income,k as IncomeCategoriesDisabled,D as MerchantHistoryAndLockedCandidate,R as MultiAccount,M as Refund,P as RefundFallback,V as RefundFullySettled,B as RefundPartiallySettled,U as RefundWithSurplus1078,N as RefundWithoutAccount,F as Reimbursement,W as ReimbursementFullySettled1078,G as SearchCategories,L as SpecialStatusOff,q as __namedExportsOrder,E as default};