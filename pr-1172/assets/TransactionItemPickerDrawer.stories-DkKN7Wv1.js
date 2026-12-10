import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{a as i,t as a}from"./transaction-D34JD-T5.js";import{a as o,t as s}from"./TransactionForm.utils-BMdFSH39.js";import{a as c,i as l,n as u,r as d,t as f}from"./ReceiptCreationProvider-C5ZBoWrk.js";import{a as ee,n as p,o as m,s as h}from"./transactionStepFlowStoryUtils-BA-jGzv1.js";import{n as g,t as _}from"./TransactionItemPickerDrawer-DaHjlfNI.js";import{c as v,i as y,l as b,n as x,o as te,r as S,t as C}from"./transactionLinkCandidateFixtures-DFmaeP3J.js";function w(e){let t=d(),[n,r]=(0,E.useState)(e.pickerCategoryId),i=c(e.filteredCategoryOptions,t?.categories),a=s(i);return(0,T.jsx)(_,{...e,filteredCategoryOptions:i,categoryGroups:a,categoryParentOptions:t?.categoryParentOptions,onAddCategory:t?.addCategory,pickerCategoryId:n,selectedCategoryGroup:a.find(e=>e.categories.some(e=>e.id===n)),onGroupSelect:(e,t)=>r(t??``),onCategoryToggle:e=>r(t=>t===e?``:e)})}var T,E,D,O,k,A,j,M,N,P,F,I,L,R,z,B,V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{T=r(),a(),E=e(n()),x(),u(),l(),o(),m(),p(),g(),{expect:D,userEvent:O,within:k}=__STORYBOOK_MODULE_TEST__,A=[{id:`expense-gift`,name:`份子钱`,parentId:`expense-social`,parentName:`人情`,type:`expense`},{id:`expense-tip`,name:`小费`,parentId:`expense-social`,parentName:`人情`,type:`expense`},{id:`expense-game`,name:`游戏`,parentId:`expense-fun`,parentName:`玩耍`,type:`expense`},{id:`income-salary`,name:`工资收入`,parentId:`income-fixed`,parentName:`固定收入`,type:`income`}],j=[{categories:A.slice(0,2),id:`expense-social`,name:`人情`},{categories:A.slice(2,3),id:`expense-fun`,name:`玩耍`},{categories:A.slice(3),id:`income-fixed`,name:`固定收入`}],M={title:`Organisms/Transactions/TransactionItemPickerDrawer`,component:_,args:{merchantId:`amazon`,merchantName:`Amazon`,loadRefundPageAction:S,loadReimbursementPageAction:te,categoryGroups:j,filteredCategoryOptions:A,onCategoryToggle:()=>void 0,onClose:()=>void 0,onGroupSelect:()=>void 0,onPickerAdd:()=>!0,onRemoveItem:()=>void 0,onSpecialStatusChange:()=>void 0,open:!0,pickerAmount:`1280`,pickerCategoryId:`expense-tip`,pickerErrors:{},selectedAccountCurrency:`JPY`,selectedCategoryGroup:j[0],pickerSpecialStatus:`pendingReimbursement`,specialStatusEnabled:!0},render:function(e){let[t,n]=(0,E.useState)(e.pickerMode??`expense`),[r,a]=(0,E.useState)(e.pickerRefundCandidate??e.pickerReimbursementCandidate??null),[o,s]=(0,E.useState)(e.pickerAmount);return(0,T.jsx)(_,{...e,pickerMode:t,onPickerModeChange:e=>{n(e),a(null)},pickerRefundCandidate:r,pickerReimbursementCandidate:r,pickerAmount:o,onPickerAmountChange:s,onRefundItemChange:e=>{a(e),s(e?i(e):``)},onReimbursementItemChange:e=>{a(e),s(e?i(e):``)}})},parameters:{layout:`fullscreen`}},N={name:`历史商家优先 · 已添加原支出锁定`,args:{pickerMode:`refund`,loadRefundPageAction:async e=>({...await S(e),items:e.settled?[]:[v,...C.slice(0,3)],historyMerchantIds:[v.merchantId??``]}),lockedLinkAmounts:new Map([[v.id,`750`]])}},P={name:`选择分类`},F={name:`多账户支出：收入分类不可选`,args:{disabledCategoryType:`income`,pickerSpecialStatus:null}},I={name:`多账户收入：支出分类不可选`,args:{disabledCategoryType:`expense`,pickerCategoryId:`system-refund`,pickerMode:`refund`,pickerSpecialStatus:null}},L={name:`跨币种报销 · 84 CNY 折 2000 JPY · 倒赚 0.01 CNY`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:{...b,amount:`2000`,refundedAmount:`0`,remainingRefundableAmount:`2000`,accountCurrency:`JPY`},selectedAccountCurrency:`CNY`,pickerAmount:`84.00`,pickerLinkRate:{rate:23.8124,rateDate:`2026-11-20`},pickerRateMissing:!1},play:async({canvasElement:e})=>{let t=k(e.ownerDocument.body);await D(await t.findByText(/按 11\/20 汇率/)).toBeVisible(),await D(await t.findByText(/0.01 CNY 算作收入/)).toBeVisible()}},R={name:`退款 · 商家三笔支出 · 未选`,args:{pickerMode:`refund`}},z={name:`退款 · 未选收款账户可先选原支出`,args:{pickerMode:`refund`,pickerAmount:``,selectedAccountCurrency:void 0}},B={name:`退款 · 回退全部`,args:{pickerMode:`refund`,loadRefundPageAction:y}},V={name:`报销 · 已选且金额已填`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:b,pickerAmount:`3280`}},H={name:`收入`,args:{pickerMode:`income`,pickerCategoryId:`income-salary`,selectedCategoryGroup:j[2]}},U={name:`特殊状态关闭`,args:{specialStatusEnabled:!1}},W={name:`多账户 · 禁用收入退款报销`,args:{multiAccount:!0}},G={name:`编辑 · 已关联原支出不在首页`,args:{pickerMode:`refund`,pickerModeLocked:!0,editingItemId:1,pickerRefundCandidate:v,pickerAmount:`3280`}},K={name:`退款 · 部分退款自动填剩余`,args:{pickerMode:`refund`,pickerRefundCandidate:{...b,id:`partially-settled`,amount:`5000`,refundedAmount:`2000`,remainingRefundableAmount:`3000`},pickerAmount:`3000`}},q={name:`退款 · 已全额退款显示零金额`,args:{pickerMode:`refund`,pickerRefundCandidate:{...b,id:`fully-settled`,refundedAmount:`3280`,remainingRefundableAmount:`0`},pickerAmount:``}},J={...C[2],refundedAmount:`1080`,remainingRefundableAmount:`500`},Y={name:`退款 · 剩余 ¥500 / 输入 ¥1,200 / 超额 ¥700`,args:{pickerMode:`refund`,pickerRefundCandidate:J,pickerAmount:`1200`,loadRefundPageAction:async e=>{let t=await S(e);return{...t,items:t.items.map(e=>e.id===J.id?J:e)}}}},X={name:`报销 · 原支出已抵完，后续计入收入`,args:{pickerMode:`reimbursement`,pickerReimbursementCandidate:{...b,remainingRefundableAmount:`0`},pickerAmount:``}},Z={name:`搜索分类只保留匹配分段`,play:async({canvasElement:e})=>{let t=k(e.ownerDocument.body);await O.type(await t.findByRole(`textbox`,{name:`搜索小分类`}),`游戏`)}},Q={name:`新增小分类弹层（预填上级）`,decorators:ee,render:function(e){return(0,T.jsx)(f,{data:h([{id:`expense-social`,name:`人情`,type:`expense`},{id:`expense-fun`,name:`玩耍`,type:`expense`},{id:`income-fixed`,name:`固定收入`,type:`income`}]),children:(0,T.jsx)(w,{...e})})},play:async({canvasElement:e})=>{let t=k(e.ownerDocument.body);await O.click(k(await t.findByRole(`group`,{name:`人情`})).getByRole(`button`,{name:`新增分类`}))}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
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
}`,...N.parameters?.docs?.source}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  name: "选择分类"
}`,...P.parameters?.docs?.source}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  name: "多账户支出：收入分类不可选",
  args: {
    disabledCategoryType: "income",
    pickerSpecialStatus: null
  }
}`,...F.parameters?.docs?.source}}},I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  name: "多账户收入：支出分类不可选",
  args: {
    disabledCategoryType: "expense",
    pickerCategoryId: "system-refund",
    pickerMode: "refund",
    pickerSpecialStatus: null
  }
}`,...I.parameters?.docs?.source}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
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
}`,...L.parameters?.docs?.source}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "退款 · 商家三笔支出 · 未选",
  args: {
    pickerMode: "refund"
  }
}`,...R.parameters?.docs?.source}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "退款 · 未选收款账户可先选原支出",
  args: {
    pickerMode: "refund",
    pickerAmount: "",
    selectedAccountCurrency: undefined
  }
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "退款 · 回退全部",
  args: {
    pickerMode: "refund",
    loadRefundPageAction: loadMerchantPriorityPage
  }
}`,...B.parameters?.docs?.source}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "报销 · 已选且金额已填",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: selectedCandidate,
    pickerAmount: "3280"
  }
}`,...V.parameters?.docs?.source}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "收入",
  args: {
    pickerMode: "income",
    pickerCategoryId: "income-salary",
    selectedCategoryGroup: categoryGroups[2]
  }
}`,...H.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "特殊状态关闭",
  args: {
    specialStatusEnabled: false
  }
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  name: "多账户 · 禁用收入退款报销",
  args: {
    multiAccount: true
  }
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "编辑 · 已关联原支出不在首页",
  args: {
    pickerMode: "refund",
    pickerModeLocked: true,
    editingItemId: 1,
    pickerRefundCandidate: offPageCandidate,
    pickerAmount: "3280"
  }
}`,...G.parameters?.docs?.source}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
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
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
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
}`,...q.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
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
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "报销 · 原支出已抵完，后续计入收入",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: {
      ...selectedCandidate,
      remainingRefundableAmount: "0"
    },
    pickerAmount: ""
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "搜索分类只保留匹配分段",
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByRole("textbox", {
      name: "搜索小分类"
    }), "游戏");
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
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
    await userEvent.click(within(await body.findByRole("group", {
      name: "人情"
    })).getByRole("button", {
      name: "新增分类"
    }));
  }
}`,...Q.parameters?.docs?.source}}},$=[`MerchantHistoryAndLockedCandidate`,`Default`,`IncomeCategoriesDisabled`,`ExpenseCategoriesDisabled`,`CrossCurrencyReimbursement1147`,`Refund`,`RefundWithoutAccount`,`RefundFallback`,`Reimbursement`,`Income`,`SpecialStatusOff`,`MultiAccount`,`EditOffPageSelection`,`RefundPartiallySettled`,`RefundFullySettled`,`RefundWithSurplus1078`,`ReimbursementFullySettled1078`,`SearchCategories`,`CreateCategory`]}))();export{Q as CreateCategory,L as CrossCurrencyReimbursement1147,P as Default,G as EditOffPageSelection,I as ExpenseCategoriesDisabled,H as Income,F as IncomeCategoriesDisabled,N as MerchantHistoryAndLockedCandidate,W as MultiAccount,R as Refund,B as RefundFallback,q as RefundFullySettled,K as RefundPartiallySettled,Y as RefundWithSurplus1078,z as RefundWithoutAccount,V as Reimbursement,X as ReimbursementFullySettled1078,Z as SearchCategories,U as SpecialStatusOff,$ as __namedExportsOrder,M as default};