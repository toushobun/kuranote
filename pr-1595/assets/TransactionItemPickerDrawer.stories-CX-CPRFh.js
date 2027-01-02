import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{a as i,t as a}from"./transaction-BJB9NCh5.js";import{n as o,t as s}from"./PickerColumnsProvider-CY_OkPdV.js";import{n as c,t as l}from"./TransactionItemPickerDrawer-D74jwVRY.js";import{c as u,i as d,l as f,n as p,o as m,r as h,t as g}from"./transactionLinkCandidateFixtures-THjxrpi_.js";var _,v,y,b,x,S,C,w,T,E,D,O,k,A,j,M,N,P,F,I,L,R,z,B,V,H,U,W,G,K,q,J;t((()=>{_=r(),o(),a(),v=e(n()),p(),c(),{expect:y,userEvent:b,within:x}=__STORYBOOK_MODULE_TEST__,S=[{id:`expense-gift`,name:`份子钱`,parentId:`expense-social`,parentName:`人情`,type:`expense`},{id:`expense-tip`,name:`小费`,parentId:`expense-social`,parentName:`人情`,type:`expense`},{id:`expense-game`,name:`游戏`,parentId:`expense-fun`,parentName:`玩耍`,type:`expense`},{id:`income-salary`,name:`工资收入`,parentId:`income-fixed`,parentName:`固定收入`,type:`income`}],C=[{categories:S.slice(0,2),id:`expense-social`,name:`人情`},{categories:S.slice(2,3),id:`expense-fun`,name:`玩耍`},{categories:S.slice(3),id:`income-fixed`,name:`固定收入`}],w={title:`Organisms/Transactions/TransactionItemPickerDrawer`,component:l,args:{merchantId:`amazon`,merchantName:`Amazon`,loadRefundPageAction:h,loadReimbursementPageAction:m,categoryGroups:C,filteredCategoryOptions:S,onCategoryToggle:()=>void 0,onClose:()=>void 0,onGroupSelect:()=>void 0,onPickerAdd:()=>!0,onRemoveItem:()=>void 0,onSpecialStatusChange:()=>void 0,open:!0,pickerAmount:`1280`,pickerCategoryId:`expense-tip`,pickerErrors:{},selectedAccountCurrency:`JPY`,selectedCategoryGroup:C[0],pickerSpecialStatus:`pendingReimbursement`,specialStatusEnabled:!0},render:function(e){let[t,n]=(0,v.useState)(e.pickerMode??`expense`),[r,a]=(0,v.useState)(e.pickerRefundCandidate??e.pickerReimbursementCandidate??null),[o,s]=(0,v.useState)(e.pickerAmount);return(0,_.jsx)(l,{...e,pickerMode:t,onPickerModeChange:e=>{n(e),a(null)},pickerRefundCandidate:r,pickerReimbursementCandidate:r,pickerAmount:o,onPickerAmountChange:s,onRefundItemChange:e=>{a(e),s(e?i(e):``)},onReimbursementItemChange:e=>{a(e),s(e?i(e):``)}})},parameters:{layout:`fullscreen`}},T={name:`历史商家优先 · 已添加原支出锁定`,args:{pickerMode:`refund`,loadRefundPageAction:async e=>({...await h(e),items:e.settled?[]:[u,...g.slice(0,3)],historyMerchantIds:[u.merchantId??``]}),lockedLinkAmounts:new Map([[u.id,`750`]])}},E={name:`选择分类`},D={name:`多账户支出：收入分类不可选`,args:{disabledCategoryType:`income`,pickerSpecialStatus:null}},O={name:`多账户收入：支出分类不可选`,args:{disabledCategoryType:`expense`,pickerCategoryId:`system-refund`,pickerMode:`refund`,pickerSpecialStatus:null}},k={name:`跨币种报销 · 84 CNY 折 2000 JPY · 整笔抵消`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:{...f,amount:`2000`,refundedAmount:`0`,remainingRefundableAmount:`2000`,accountCurrency:`JPY`},selectedAccountCurrency:`CNY`,pickerAmount:`84.00`,pickerLinkRate:{rate:23.8124,rateDate:`2026-11-20`},pickerRateMissing:!1},play:async({canvasElement:e})=>{let t=x(e.ownerDocument.body);await y(await t.findByText(/按 11\/20 汇率/)).toBeVisible(),await y(t.queryByText(/算作收入/)).not.toBeInTheDocument()}},A={name:`退款 · 商家三笔支出 · 未选`,args:{pickerMode:`refund`}},j={name:`退款 · 未选收款账户可先选原支出`,args:{pickerMode:`refund`,pickerAmount:``,selectedAccountCurrency:void 0}},M={name:`退款 · 回退全部`,args:{pickerMode:`refund`,loadRefundPageAction:d}},N={name:`报销 · 已选且金额已填`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:f,pickerAmount:`3280`}},P={name:`收入`,args:{pickerMode:`income`,pickerCategoryId:`income-salary`,selectedCategoryGroup:C[2]}},F={name:`特殊状态关闭`,args:{specialStatusEnabled:!1}},I={name:`多账户 · 禁用收入退款报销`,args:{multiAccount:!0}},L={name:`编辑 · 已关联原支出不在首页`,args:{pickerMode:`refund`,pickerModeLocked:!0,editingItemId:1,pickerRefundCandidate:u,pickerAmount:`3280`}},R={name:`退款 · 部分退款自动填剩余`,args:{pickerMode:`refund`,pickerRefundCandidate:{...f,id:`partially-settled`,amount:`5000`,refundedAmount:`2000`,remainingRefundableAmount:`3000`},pickerAmount:`3000`}},z={name:`退款 · 已全额退款显示零金额`,args:{pickerMode:`refund`,pickerRefundCandidate:{...f,id:`fully-settled`,refundedAmount:`3280`,remainingRefundableAmount:`0`,isSettled:!0},pickerAmount:``}},B={...g[2],refundedAmount:`1080`,remainingRefundableAmount:`500`},V={name:`退款 · 剩余 ¥500 / 输入 ¥1,200 / 超额 ¥700`,args:{pickerMode:`refund`,pickerRefundCandidate:B,pickerAmount:`1200`,loadRefundPageAction:async e=>{let t=await h(e);return{...t,items:t.items.map(e=>e.id===B.id?B:e)}}}},H={name:`报销 · 原支出已抵完，后续计入收入`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:{...f,remainingRefundableAmount:`0`,isSettled:!0},pickerAmount:``}},U={name:`搜索分类只保留匹配分段`,play:async({canvasElement:e})=>{let t=x(e.ownerDocument.body);await b.type(await t.findByRole(`textbox`,{name:`搜索小分类`}),`游戏`)}},W={name:`每行 3 个`,decorators:[e=>(0,_.jsx)(s,{initialPreferences:{categoryPickerColumns:3},children:(0,_.jsx)(e,{})})]},G={name:`每行 6 个`,decorators:[e=>(0,_.jsx)(s,{initialPreferences:{categoryPickerColumns:6},children:(0,_.jsx)(e,{})})]},K={name:`设置菜单 · 每行 4 个`,play:async({canvasElement:e})=>{await b.click(await x(e.ownerDocument.body).findByRole(`button`,{name:`设置`}))}},q={name:`报销 · 一次勾选多笔（#1591）`,args:{pickerMode:`reimbursement`},render:function(e){let[t,n]=(0,v.useState)(g.slice(0,2));return(0,_.jsx)(l,{...e,onPickerModeChange:()=>void 0,onPickerAmountChange:()=>void 0,pickerReimbursementCandidate:t[0]??null,pickerAmount:t[0]?.remainingRefundableAmount??``,pickerLinkSelection:t,pickerLinkSelectionTotal:String(t.reduce((e,t)=>e+Number(t.remainingRefundableAmount),0)),onLinkCandidateToggle:(e,t)=>n(e=>e.some(e=>e.id===t.id)?e.filter(e=>e.id!==t.id):[...e,t])})},play:async({canvasElement:e})=>{let t=x(e.ownerDocument.body);await y(await t.findByText(`已选 2 笔`)).toBeVisible(),await y(t.getByRole(`button`,{name:`添加 2 条`})).toBeEnabled()}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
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
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  name: "选择分类"
}`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "多账户支出：收入分类不可选",
  args: {
    disabledCategoryType: "income",
    pickerSpecialStatus: null
  }
}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: "多账户收入：支出分类不可选",
  args: {
    disabledCategoryType: "expense",
    pickerCategoryId: "system-refund",
    pickerMode: "refund",
    pickerSpecialStatus: null
  }
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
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
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: "退款 · 商家三笔支出 · 未选",
  args: {
    pickerMode: "refund"
  }
}`,...A.parameters?.docs?.source}}},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  name: "退款 · 未选收款账户可先选原支出",
  args: {
    pickerMode: "refund",
    pickerAmount: "",
    selectedAccountCurrency: undefined
  }
}`,...j.parameters?.docs?.source}}},M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  name: "退款 · 回退全部",
  args: {
    pickerMode: "refund",
    loadRefundPageAction: loadMerchantPriorityPage
  }
}`,...M.parameters?.docs?.source}}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  name: "报销 · 已选且金额已填",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: selectedCandidate,
    pickerAmount: "3280"
  }
}`,...N.parameters?.docs?.source}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  name: "收入",
  args: {
    pickerMode: "income",
    pickerCategoryId: "income-salary",
    selectedCategoryGroup: categoryGroups[2]
  }
}`,...P.parameters?.docs?.source}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  name: "特殊状态关闭",
  args: {
    specialStatusEnabled: false
  }
}`,...F.parameters?.docs?.source}}},I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  name: "多账户 · 禁用收入退款报销",
  args: {
    multiAccount: true
  }
}`,...I.parameters?.docs?.source}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "编辑 · 已关联原支出不在首页",
  args: {
    pickerMode: "refund",
    pickerModeLocked: true,
    editingItemId: 1,
    pickerRefundCandidate: offPageCandidate,
    pickerAmount: "3280"
  }
}`,...L.parameters?.docs?.source}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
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
}`,...R.parameters?.docs?.source}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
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
}`,...z.parameters?.docs?.source}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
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
}`,...V.parameters?.docs?.source}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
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
}`,...H.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "搜索分类只保留匹配分段",
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByRole("textbox", {
      name: "搜索小分类"
    }), "游戏");
  }
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  name: "每行 3 个",
  decorators: [Story => <PickerColumnsProvider initialPreferences={{
    categoryPickerColumns: 3
  }}>
        <Story />
      </PickerColumnsProvider>]
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "每行 6 个",
  decorators: [Story => <PickerColumnsProvider initialPreferences={{
    categoryPickerColumns: 6
  }}>
        <Story />
      </PickerColumnsProvider>]
}`,...G.parameters?.docs?.source}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  name: "设置菜单 · 每行 4 个",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole("button", {
      name: "设置"
    }));
  }
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "报销 · 一次勾选多笔（#1591）",
  args: {
    pickerMode: "reimbursement"
  },
  render: function Render(args) {
    const [selection, setSelection] = useState(candidateItems.slice(0, 2));
    return <TransactionItemPickerDrawer {...args} onPickerModeChange={() => undefined} onPickerAmountChange={() => undefined} pickerReimbursementCandidate={selection[0] ?? null} pickerAmount={selection[0]?.remainingRefundableAmount ?? ""} pickerLinkSelection={selection} pickerLinkSelectionTotal={String(selection.reduce((sum, item) => sum + Number(item.remainingRefundableAmount), 0))} onLinkCandidateToggle={(_kind, item) => setSelection(current => current.some(entry => entry.id === item.id) ? current.filter(entry => entry.id !== item.id) : [...current, item])} />;
  },
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText("已选 2 笔")).toBeVisible();
    await expect(body.getByRole("button", {
      name: "添加 2 条"
    })).toBeEnabled();
  }
}`,...q.parameters?.docs?.source}}},J=[`MerchantHistoryAndLockedCandidate`,`Default`,`IncomeCategoriesDisabled`,`ExpenseCategoriesDisabled`,`CrossCurrencyReimbursement1147`,`Refund`,`RefundWithoutAccount`,`RefundFallback`,`Reimbursement`,`Income`,`SpecialStatusOff`,`MultiAccount`,`EditOffPageSelection`,`RefundPartiallySettled`,`RefundFullySettled`,`RefundWithSurplus1078`,`ReimbursementFullySettled1078`,`SearchCategories`,`ThreeColumns`,`SixColumns`,`SettingsMenu`,`ReimbursementMultiSelect1591`]}))();export{k as CrossCurrencyReimbursement1147,E as Default,L as EditOffPageSelection,O as ExpenseCategoriesDisabled,P as Income,D as IncomeCategoriesDisabled,T as MerchantHistoryAndLockedCandidate,I as MultiAccount,A as Refund,M as RefundFallback,z as RefundFullySettled,R as RefundPartiallySettled,V as RefundWithSurplus1078,j as RefundWithoutAccount,N as Reimbursement,H as ReimbursementFullySettled1078,q as ReimbursementMultiSelect1591,U as SearchCategories,K as SettingsMenu,G as SixColumns,F as SpecialStatusOff,W as ThreeColumns,J as __namedExportsOrder,w as default};