import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{a as i,t as a}from"./transaction-DWCZA89_.js";import{a as o,t as s}from"./TransactionForm.utils-BMdFSH39.js";import{a as c,i as l,n as u,r as d,t as f}from"./ReceiptCreationProvider-BBHhydQL.js";import{a as p,n as m,o as h,s as g}from"./transactionStepFlowStoryUtils-DOAZEVYM.js";import{n as _,t as v}from"./TransactionItemPickerDrawer-Bu3ZT2lk.js";import{n as ee,t as te}from"./PickerColumnsProvider-DRHIXX5C.js";import{c as y,i as ne,l as b,n as re,o as ie,r as x,t as S}from"./transactionLinkCandidateFixtures-BCZGQcLC.js";function ae(e){let t=d(),[n,r]=(0,w.useState)(e.pickerCategoryId),i=c(e.filteredCategoryOptions,t?.categories),a=s(i);return(0,C.jsx)(v,{...e,filteredCategoryOptions:i,categoryGroups:a,categoryParentOptions:t?.categoryParentOptions,onAddCategory:t?.addCategory,pickerCategoryId:n,selectedCategoryGroup:a.find(e=>e.categories.some(e=>e.id===n)),onGroupSelect:(e,t)=>r(t??``),onCategoryToggle:e=>r(t=>t===e?``:e)})}var C,w,T,E,D,O,k,A,j,M,N,P,F,I,L,R,z,B,V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{C=r(),ee(),a(),w=e(n()),re(),u(),l(),o(),h(),m(),_(),{expect:T,userEvent:E,within:D}=__STORYBOOK_MODULE_TEST__,O=[{id:`expense-gift`,name:`份子钱`,parentId:`expense-social`,parentName:`人情`,type:`expense`},{id:`expense-tip`,name:`小费`,parentId:`expense-social`,parentName:`人情`,type:`expense`},{id:`expense-game`,name:`游戏`,parentId:`expense-fun`,parentName:`玩耍`,type:`expense`},{id:`income-salary`,name:`工资收入`,parentId:`income-fixed`,parentName:`固定收入`,type:`income`}],k=[{categories:O.slice(0,2),id:`expense-social`,name:`人情`},{categories:O.slice(2,3),id:`expense-fun`,name:`玩耍`},{categories:O.slice(3),id:`income-fixed`,name:`固定收入`}],A={title:`Organisms/Transactions/TransactionItemPickerDrawer`,component:v,args:{merchantId:`amazon`,merchantName:`Amazon`,loadRefundPageAction:x,loadReimbursementPageAction:ie,categoryGroups:k,filteredCategoryOptions:O,onCategoryToggle:()=>void 0,onClose:()=>void 0,onGroupSelect:()=>void 0,onPickerAdd:()=>!0,onRemoveItem:()=>void 0,onSpecialStatusChange:()=>void 0,open:!0,pickerAmount:`1280`,pickerCategoryId:`expense-tip`,pickerErrors:{},selectedAccountCurrency:`JPY`,selectedCategoryGroup:k[0],pickerSpecialStatus:`pendingReimbursement`,specialStatusEnabled:!0},render:function(e){let[t,n]=(0,w.useState)(e.pickerMode??`expense`),[r,a]=(0,w.useState)(e.pickerRefundCandidate??e.pickerReimbursementCandidate??null),[o,s]=(0,w.useState)(e.pickerAmount);return(0,C.jsx)(v,{...e,pickerMode:t,onPickerModeChange:e=>{n(e),a(null)},pickerRefundCandidate:r,pickerReimbursementCandidate:r,pickerAmount:o,onPickerAmountChange:s,onRefundItemChange:e=>{a(e),s(e?i(e):``)},onReimbursementItemChange:e=>{a(e),s(e?i(e):``)}})},parameters:{layout:`fullscreen`}},j={name:`历史商家优先 · 已添加原支出锁定`,args:{pickerMode:`refund`,loadRefundPageAction:async e=>({...await x(e),items:e.settled?[]:[y,...S.slice(0,3)],historyMerchantIds:[y.merchantId??``]}),lockedLinkAmounts:new Map([[y.id,`750`]])}},M={name:`选择分类`},N={name:`多账户支出：收入分类不可选`,args:{disabledCategoryType:`income`,pickerSpecialStatus:null}},P={name:`多账户收入：支出分类不可选`,args:{disabledCategoryType:`expense`,pickerCategoryId:`system-refund`,pickerMode:`refund`,pickerSpecialStatus:null}},F={name:`跨币种报销 · 84 CNY 折 2000 JPY · 整笔抵消`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:{...b,amount:`2000`,refundedAmount:`0`,remainingRefundableAmount:`2000`,accountCurrency:`JPY`},selectedAccountCurrency:`CNY`,pickerAmount:`84.00`,pickerLinkRate:{rate:23.8124,rateDate:`2026-11-20`},pickerRateMissing:!1},play:async({canvasElement:e})=>{let t=D(e.ownerDocument.body);await T(await t.findByText(/按 11\/20 汇率/)).toBeVisible(),await T(t.queryByText(/算作收入/)).not.toBeInTheDocument()}},I={name:`退款 · 商家三笔支出 · 未选`,args:{pickerMode:`refund`}},L={name:`退款 · 未选收款账户可先选原支出`,args:{pickerMode:`refund`,pickerAmount:``,selectedAccountCurrency:void 0}},R={name:`退款 · 回退全部`,args:{pickerMode:`refund`,loadRefundPageAction:ne}},z={name:`报销 · 已选且金额已填`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:b,pickerAmount:`3280`}},B={name:`收入`,args:{pickerMode:`income`,pickerCategoryId:`income-salary`,selectedCategoryGroup:k[2]}},V={name:`特殊状态关闭`,args:{specialStatusEnabled:!1}},H={name:`多账户 · 禁用收入退款报销`,args:{multiAccount:!0}},U={name:`编辑 · 已关联原支出不在首页`,args:{pickerMode:`refund`,pickerModeLocked:!0,editingItemId:1,pickerRefundCandidate:y,pickerAmount:`3280`}},W={name:`退款 · 部分退款自动填剩余`,args:{pickerMode:`refund`,pickerRefundCandidate:{...b,id:`partially-settled`,amount:`5000`,refundedAmount:`2000`,remainingRefundableAmount:`3000`},pickerAmount:`3000`}},G={name:`退款 · 已全额退款显示零金额`,args:{pickerMode:`refund`,pickerRefundCandidate:{...b,id:`fully-settled`,refundedAmount:`3280`,remainingRefundableAmount:`0`,isSettled:!0},pickerAmount:``}},K={...S[2],refundedAmount:`1080`,remainingRefundableAmount:`500`},q={name:`退款 · 剩余 ¥500 / 输入 ¥1,200 / 超额 ¥700`,args:{pickerMode:`refund`,pickerRefundCandidate:K,pickerAmount:`1200`,loadRefundPageAction:async e=>{let t=await x(e);return{...t,items:t.items.map(e=>e.id===K.id?K:e)}}}},J={name:`报销 · 原支出已抵完，后续计入收入`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:{...b,remainingRefundableAmount:`0`,isSettled:!0},pickerAmount:``}},Y={name:`搜索分类只保留匹配分段`,play:async({canvasElement:e})=>{let t=D(e.ownerDocument.body);await E.type(await t.findByRole(`textbox`,{name:`搜索小分类`}),`游戏`)}},X={name:`新增小分类弹层（预填上级）`,decorators:p,render:function(e){return(0,C.jsx)(f,{data:g([{id:`expense-social`,name:`人情`,type:`expense`},{id:`expense-fun`,name:`玩耍`,type:`expense`},{id:`income-fixed`,name:`固定收入`,type:`income`}]),children:(0,C.jsx)(ae,{...e})})},play:async({canvasElement:e})=>{let t=D(e.ownerDocument.body);await E.click(await t.findByRole(`button`,{name:`设置`})),await E.click(await t.findByRole(`menuitem`,{name:`新增分类`}))}},Z={name:`每行 3 个`,decorators:[e=>(0,C.jsx)(te,{initialCategoryColumns:3,children:(0,C.jsx)(e,{})})]},Q={name:`设置菜单 · 每行 4 个`,args:{categoryParentOptions:[{id:`expense-social`,name:`人情`,type:`expense`}],onAddCategory:()=>{}},play:async({canvasElement:e})=>{await E.click(await D(e.ownerDocument.body).findByRole(`button`,{name:`设置`}))}},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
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
}`,...j.parameters?.docs?.source}}},M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  name: "选择分类"
}`,...M.parameters?.docs?.source}}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  name: "多账户支出：收入分类不可选",
  args: {
    disabledCategoryType: "income",
    pickerSpecialStatus: null
  }
}`,...N.parameters?.docs?.source}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  name: "多账户收入：支出分类不可选",
  args: {
    disabledCategoryType: "expense",
    pickerCategoryId: "system-refund",
    pickerMode: "refund",
    pickerSpecialStatus: null
  }
}`,...P.parameters?.docs?.source}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  name: "跨币种报销 · 84 CNY 折 2000 JPY · 整笔抵消",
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
    await expect(body.queryByText(/算作收入/)).not.toBeInTheDocument();
  }
}`,...F.parameters?.docs?.source}}},I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  name: "退款 · 商家三笔支出 · 未选",
  args: {
    pickerMode: "refund"
  }
}`,...I.parameters?.docs?.source}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "退款 · 未选收款账户可先选原支出",
  args: {
    pickerMode: "refund",
    pickerAmount: "",
    selectedAccountCurrency: undefined
  }
}`,...L.parameters?.docs?.source}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "退款 · 回退全部",
  args: {
    pickerMode: "refund",
    loadRefundPageAction: loadMerchantPriorityPage
  }
}`,...R.parameters?.docs?.source}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "报销 · 已选且金额已填",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: selectedCandidate,
    pickerAmount: "3280"
  }
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "收入",
  args: {
    pickerMode: "income",
    pickerCategoryId: "income-salary",
    selectedCategoryGroup: categoryGroups[2]
  }
}`,...B.parameters?.docs?.source}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "特殊状态关闭",
  args: {
    specialStatusEnabled: false
  }
}`,...V.parameters?.docs?.source}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "多账户 · 禁用收入退款报销",
  args: {
    multiAccount: true
  }
}`,...H.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "编辑 · 已关联原支出不在首页",
  args: {
    pickerMode: "refund",
    pickerModeLocked: true,
    editingItemId: 1,
    pickerRefundCandidate: offPageCandidate,
    pickerAmount: "3280"
  }
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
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
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "退款 · 已全额退款显示零金额",
  args: {
    pickerMode: "refund",
    pickerRefundCandidate: {
      ...selectedCandidate,
      id: "fully-settled",
      refundedAmount: "3280",
      remainingRefundableAmount: "0",
      isSettled: true
    },
    pickerAmount: ""
  }
}`,...G.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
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
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "报销 · 原支出已抵完，后续计入收入",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: {
      ...selectedCandidate,
      remainingRefundableAmount: "0",
      isSettled: true
    },
    pickerAmount: ""
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "搜索分类只保留匹配分段",
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByRole("textbox", {
      name: "搜索小分类"
    }), "游戏");
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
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
    }, {
      id: "income-fixed",
      name: "固定收入",
      type: "income"
    }];
    return <ReceiptCreationProvider data={receiptCategoryCreationData(parents)}>
        <CreateCategoryStoryBody {...args} />
      </ReceiptCreationProvider>;
  },
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("button", {
      name: "设置"
    }));
    await userEvent.click(await body.findByRole("menuitem", {
      name: "新增分类"
    }));
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "每行 3 个",
  decorators: [Story => <PickerColumnsProvider initialCategoryColumns={3}>
        <Story />
      </PickerColumnsProvider>]
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "设置菜单 · 每行 4 个",
  args: {
    categoryParentOptions: [{
      id: "expense-social",
      name: "人情",
      type: "expense"
    }],
    onAddCategory: () => {}
  },
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole("button", {
      name: "设置"
    }));
  }
}`,...Q.parameters?.docs?.source}}},$=[`MerchantHistoryAndLockedCandidate`,`Default`,`IncomeCategoriesDisabled`,`ExpenseCategoriesDisabled`,`CrossCurrencyReimbursement1147`,`Refund`,`RefundWithoutAccount`,`RefundFallback`,`Reimbursement`,`Income`,`SpecialStatusOff`,`MultiAccount`,`EditOffPageSelection`,`RefundPartiallySettled`,`RefundFullySettled`,`RefundWithSurplus1078`,`ReimbursementFullySettled1078`,`SearchCategories`,`CreateCategory`,`ThreeColumns`,`SettingsMenu`]}))();export{X as CreateCategory,F as CrossCurrencyReimbursement1147,M as Default,U as EditOffPageSelection,P as ExpenseCategoriesDisabled,B as Income,N as IncomeCategoriesDisabled,j as MerchantHistoryAndLockedCandidate,H as MultiAccount,I as Refund,R as RefundFallback,G as RefundFullySettled,W as RefundPartiallySettled,q as RefundWithSurplus1078,L as RefundWithoutAccount,z as Reimbursement,J as ReimbursementFullySettled1078,Y as SearchCategories,Q as SettingsMenu,V as SpecialStatusOff,Z as ThreeColumns,$ as __namedExportsOrder,A as default};