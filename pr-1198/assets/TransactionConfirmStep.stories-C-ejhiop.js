import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,r}from"./transactionStepFlow-BNIJ5Kqf.js";import{a as ee,n as te,r as ne,t as re}from"./transactionStepFlowStoryUtils-DGSlTTfP.js";import{c as ie,l as ae,s as oe,u as se}from"./useReceiptMerchantPicker-C9oo_5q_.js";import{n as ce,t as i}from"./TransactionStepFlow-CI4ElB9K.js";import{a as le,n as a,r as o,s,t as ue}from"./transactionReceipt-DUPQ-E0c.js";function c({itemsOptions:e,note:t}){let r={items:e.initialItems??[],merchantId:`seven`,note:t,payments:e.initialPayments??[{accountId:`paypay`,amount:null}],transactionAt:``,type:`expense`},ee=ie({accountOptions:n.accounts,categoryOptions:e.categoryOptions,initialValues:r,merchantOptions:n.merchants});return(0,l.jsx)(ae,{...e,readOnly:!0,form:ee,accountOptions:n.accounts,amountItemId:null,onAmountItemChange:()=>{},action:()=>{},saving:!1,onMerchantClick:()=>{},onAccountSelect:()=>{}})}var l,de=e((()=>{l=t(),se(),oe(),r(),c.__docgenInfo={description:`只读小票（#962）的测试 / Storybook 外壳：已选 7-Eleven，明细与付款按参数预填。`,methods:[],displayName:`ReadOnlyReceipt`,props:{itemsOptions:{required:!0,tsType:{name:`ItemsStepOptions`},description:``},note:{required:!0,tsType:{name:`string`},description:``}}}}));async function u(e,t=`7-Eleven`){let n=h(e.ownerDocument.body);n.queryByRole(`button`,{name:`修改商家：请选择商家`})&&(await ne(e),await m.click(n.getAllByRole(`button`,{name:t})[0]),await n.findByRole(`button`,{name:`保存记账`}))}async function d(e,t){return await u(e),m.click(h(e.ownerDocument.body).getByRole(`button`,{name:t}))}var f,p,m,h,fe,g,_,v,pe,y,b,x,S,C,w,T,E,D,O,k,A,j,M,N,P,F,I,L,R,z,B,V,H,U,W,G,K,q,J,Y,X,Z,Q,$,me;e((()=>{f=t(),ce(),te(),r(),de(),ue(),{expect:p,userEvent:m,within:h}=__STORYBOOK_MODULE_TEST__,fe={title:`Organisms/Transactions/TransactionConfirmStep`,component:i,decorators:ee,args:{...n,...o,itemsOptions:{...o.itemsOptions,...a}},render:e=>(0,f.jsx)(i,{...e,itemsOptions:{...e.itemsOptions,categoryOptions:e.itemsOptions?.categoryOptions??[],initialPayments:e.itemsOptions?.initialPayments??o.itemsOptions?.initialPayments}}),play:({canvasElement:e})=>u(e),parameters:{viewport:{defaultViewport:`mobile2`}}},g={...a,initialPayments:[{accountId:``,amount:null}]},_={name:`首次选商家：明细与付款账户读取中`,args:{itemsOptions:{...g,initialItems:[]},suggestionsMerchantId:`coffee`,suggestions:void 0},play:async({canvasElement:e})=>{await u(e),await re(e)}},v={name:`自动明细待输入：整行可编辑，金额独立编辑`,args:{suggestionsMerchantId:`seven`,suggestions:{...le,recommendedAccountIds:[`paypay`]},itemsOptions:a}},pe={...a,initialItems:[],categoryOptions:[...a.categoryOptions,{id:`refund-system`,name:`退款`,parentId:`special-income`,parentName:`特殊收入`,systemKey:`refund`,type:`income`}]},y={name:`自动带出退款：未选择原支出`,args:{itemsOptions:pe,suggestionsMerchantId:`seven`,suggestions:{automaticCategoryIds:[`refund-system`],recommendedAccountIds:[`paypay`],quickAmounts:[]}},play:async({canvasElement:e})=>{await u(e);let t=h(e.ownerDocument.body);await p(await t.findByRole(`button`,{name:`第1条退款明细：选择原支出`})).toBeVisible(),await p(t.getByText(`还没选原支出`)).toBeVisible()}},b={name:`自动带出退款：未选原支出点保存后`,args:y.args,play:async({canvasElement:e})=>{await u(e);let t=h(e.ownerDocument.body);await t.findByRole(`button`,{name:`第1条退款明细：选择原支出`}),await m.click(t.getByRole(`button`,{name:`保存记账`})),await p(t.getByRole(`button`,{name:`请为退款明细选择原支出`})).toBeVisible()}},x={name:`只自动选付款账户：显示自动添加提示`,args:{...v.args,itemsOptions:g,suggestions:{automaticCategoryIds:[],quickAmounts:[],recommendedAccountIds:[`paypay`]}}},S={play:({canvasElement:e})=>u(e,`星巴克`),name:`第一次去的商家：添加付款账户`,args:{suggestionsMerchantId:`coffee`,suggestions:{automaticCategoryIds:[],quickAmounts:[],recommendedAccountIds:[]},itemsOptions:g}},C={name:`第一次去的商家：尝试保存后显示校验提示`,args:S.args,play:async({canvasElement:e})=>{await u(e,`星巴克`),await m.click(h(e.ownerDocument.body).getByRole(`button`,{name:`保存记账`}))}},w={name:`多账户已对上：可改账户与支付金额`,args:{itemsOptions:{...a,initialItems:[{categoryId:`lunch`,amount:`8000`},{categoryId:`storage`,amount:`2000`}],initialPayments:s}}},T={name:`纯收入：多账户收款已对上`,args:{itemsOptions:{...a,initialItems:[{categoryId:`points`,amount:`10000`}],initialPayments:s}}},E={...T,name:`纯收入多账户：新增明细默认选中收入分类`,play:async({canvasElement:e})=>{await d(e,`添加明细`),await p(await h(e.ownerDocument.body).findByRole(`button`,{name:/积分返还/,pressed:!0})).toBeInTheDocument()}},D={...w,name:`新增明细：滚动到大分类并点选小分类`,play:async({canvasElement:e})=>{await d(e,`添加明细`);let t=h(e.ownerDocument.body);await m.click(await t.findByRole(`button`,{name:/日用品/})),await m.click(await t.findByRole(`button`,{name:/收纳/})),await p(await t.findByRole(`button`,{name:/收纳/,pressed:!0})).toBeInTheDocument()}},O={name:`收支混合：只允许一个账户`,args:{itemsOptions:{...a,initialItems:[{categoryId:`lunch`,amount:`8000`},{categoryId:`points`,amount:`100`}]}}},k={name:`多账户：添加付款账户抽屉`,args:{...w.args,suggestionsMerchantId:`seven`,suggestions:{automaticCategoryIds:[],quickAmounts:[],recommendedAccountIds:[`paypay`,`cash`]}},play:async({canvasElement:e})=>{await d(e,`添加付款账户`);let t=h(await h(e.ownerDocument.body).findByRole(`radiogroup`,{name:`收支账户`}));await p(t.getByRole(`radio`,{name:`乐天银行 JPY`})).toBeInTheDocument(),await p(t.queryByRole(`alert`)).not.toBeInTheDocument()}},A={name:`多账户未对上（差额、保存时提示）`,args:{...w.args,itemsOptions:{...a,initialItems:[{categoryId:`lunch`,amount:`8000`},{categoryId:`storage`,amount:`1500`}],initialPayments:s}}},j={name:`单账户：支付金额为纯文字`},M={name:`多组小计：长名称、大金额与仅大分类`,args:{itemsOptions:{...a,categoryOptions:[...a.categoryOptions,{id:`personal-care`,name:`🧴 洗护用品`,parentId:`daily`,parentName:`🛒 日用杂货`,type:`expense`},{id:`gifts`,name:`🎁 节日与人情往来礼品及伴手礼`,parentId:`social`,parentName:`🧧 人情往来`,type:`expense`},{id:`food`,name:`🍽️ 饮食`,parentId:null,parentName:null,type:`expense`}],initialItems:[{categoryId:`lunch`,amount:`8000`},{categoryId:`personal-care`,amount:`12345678`},{categoryId:`gifts`,amount:`12345678`},{categoryId:`points`,amount:`100`},{categoryId:`food`,amount:`1200`}]}}},N={name:`单组无小计，未选分类的明细排在分组之后`,args:{itemsOptions:{...a,initialItems:[{categoryId:``,amount:`200`},{categoryId:`lunch`,amount:`680`}]}}},P={name:`样式 ④：自动添加提示与多组间距（默认主题）`,args:{...v.args,suggestions:{...le,automaticCategoryIds:[`lunch`,`coffee`,`points`],recommendedAccountIds:[`paypay`]},itemsOptions:{...a,categoryOptions:a.categoryOptions.map(e=>e.id===`coffee`?{...e,parentId:`food`,parentName:`🍽️ 饮食`}:e)}}},F={...P,name:`样式 ④：自动添加提示与多组间距（樱花主题）`,parameters:{userTheme:{initialThemeKey:`sakuraStory`}}},I={name:`待报销明细与收支混合的单账户说明`,args:{itemsOptions:{...a,initialItems:[{categoryId:`lunch`,amount:`1200`,specialStatus:`pendingReimbursement`},{categoryId:`points`,amount:`100`}]}}},L={name:`样式 ④：组内与组末都有次排时的间距`,args:{itemsOptions:{...a,initialItems:[{categoryId:`lunch`,amount:`1200`,specialStatus:`pendingReimbursement`},{categoryId:`lunch`,amount:`800`},{categoryId:`storage`,amount:`12.55`},{categoryId:`points`,amount:`100`}]}}},R=[{categoryId:`lunch`,amount:`10000`,businessNetAmount:`5000`,refundedAmount:`3000`,reimbursementAmount:`2000`}],z={name:`被其他记录退款 / 报销：合计显示净额与已退款、已报销`,args:{itemsOptions:{...a,initialItems:R}}},B={name:`只读（#962）：没有铅笔、×、可点金额与保存按钮`,render:()=>(0,f.jsx)(c,{itemsOptions:{...a,initialItems:[...R,{categoryId:`points`,amount:`100`}]},note:`退了一部分，剩下的公司报销`})},V={name:`付款账户行点击：账户选择抽屉`,play:({canvasElement:e})=>d(e,`更换支付账户 1`)},H={name:`删除账户后重新选择：没有选中项`,play:async({canvasElement:e})=>{await d(e,`删除支付账户 1`),await d(e,`添加付款账户`)}},U={name:`换成不同币种的账户：不再弹确认框`,play:async({canvasElement:e})=>{await d(e,`更换支付账户 1`),await m.click(await h(e.ownerDocument.body).findByRole(`radio`,{name:`招商银行卡 CNY`}))}},W={name:`明细两排：首排真实金额、次排小数位超出提示`,args:{itemsOptions:{...a,initialItems:[{categoryId:`lunch`,amount:`12.55`},{categoryId:`storage`,amount:`2000`}]}}},G={name:`多账户：点金额打开金额键盘（输入中小票金额不变）`,args:A.args,play:async({canvasElement:e})=>{let t=h(e.ownerDocument.body);await d(e,`修改支付账户 2 金额：¥3,000`);let n=await t.findByLabelText(`金额计算器`);await m.click(h(n).getByRole(`button`,{name:`清空`})),await m.click(h(n).getByRole(`button`,{name:`5`})),await p(t.getByRole(`button`,{name:`修改支付账户 2 金额：¥3,000`,hidden:!0})).toBeInTheDocument()}},K={name:`编辑备注：自动聚焦且只显示抽屉标题`,play:async({canvasElement:e})=>{await d(e,/^修改备注：/),await m.type(h(e.ownerDocument.body).getByRole(`textbox`,{name:`备注`}),`和同事一起吃的午饭`)}},q={name:`编辑时间（日期展开、时刻保留秒）`,play:({canvasElement:e})=>d(e,/^修改时间：/)},J={name:`保存失败`,args:{action:async()=>({error:`保存失败，请稍后重试。`})},play:({canvasElement:e})=>d(e,`保存记账`)},Y={name:`保存中`,args:{action:async()=>new Promise(()=>{})},play:J.play},X={name:`小票修改后关闭确认（保存并退出）`,play:async({canvasElement:e})=>{await d(e,/^修改备注：/);let t=h(e.ownerDocument.body);await m.type(t.getByRole(`textbox`,{name:`备注`}),`临时备注`),await m.click(t.getByRole(`button`,{name:`完成`})),await m.click(await t.findByRole(`button`,{name:`关闭记账`}))}},Z={name:`退款小票 · 抵消支出与倒赚`,args:{itemsOptions:{...a,initialItems:[{amount:`1980`,businessNetAmount:`1000`,categoryId:`points`,businessStatus:{incomeLinkRole:`refund`,offsetComposition:{refundAmount:`0`,reimbursementAmount:`0`},settlementStatus:null}}]}}},Q={name:`跨币种报销小票 · 折算与整笔抵消`,render:()=>(0,f.jsx)(c,{note:``,itemsOptions:{...a,categoryOptions:[...a.categoryOptions,{id:`reimbursement-system`,name:`报销`,parentId:`special-income`,parentName:`特殊收入`,systemKey:`reimbursement`,type:`income`}],initialPayments:[{accountId:`cny`,amount:null}],initialItems:[{id:`11471000-0000-4000-8000-000000000011`,amount:`84.00`,businessNetAmount:`0`,categoryId:`reimbursement-system`,reimbursementCandidate:{id:`11471000-0000-4000-8000-000000000001`,transactionRecordId:`11472000-0000-4000-8000-000000000001`,transactionAt:`2026-11-19T09:00:00+09:00`,merchantId:`amazon`,categoryName:`键盘`,parentCategoryName:`数码`,accountId:`paypay`,accountCurrency:`JPY`,amount:`2000`,refundedAmount:`0`,remainingRefundableAmount:`0`},savedLinkAllocation:{actualTargetAmount:`2000`,foldedBackAmount:`84.00`,convertedAmount:`2000`,incomeCurrency:`CNY`,targetCurrency:`JPY`,rate:23.8124,rateDate:`2026-11-20`}}]}}),play:async({canvasElement:e})=>{let t=h(e.ownerDocument.body);await p(await t.findByText(/^抵消原支出 .*2,000$/)).toBeVisible(),await p(t.queryByText(/抵消原支出 .*（折/)).not.toBeInTheDocument(),await p(t.queryByText(/倒赚/)).not.toBeInTheDocument()}},$={name:`原支出小票 · 已报销 CNY 折成 JPY`,render:()=>(0,f.jsx)(c,{note:``,itemsOptions:{...a,initialItems:[{amount:`2000`,businessNetAmount:`0`,categoryId:`storage`,reimbursementAmount:`2000`,crossCurrencyOffsets:[{kind:`reimbursement`,incomeAmount:`84.00`,incomeCurrency:`CNY`,convertedAmount:`2000`,targetCurrency:`JPY`}]}]}})},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "首次选商家：明细与付款账户读取中",
  args: {
    itemsOptions: {
      ...unselectedAccountItemsOptions,
      initialItems: []
    },
    suggestionsMerchantId: "coffee",
    suggestions: undefined
  },
  play: async ({
    canvasElement
  }) => {
    await enterReceipt(canvasElement);
    await expectSuggestionLoadingRows(canvasElement);
  }
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "自动明细待输入：整行可编辑，金额独立编辑",
  args: {
    suggestionsMerchantId: "seven",
    suggestions: {
      ...receiptSuggestions,
      recommendedAccountIds: ["paypay"]
    },
    itemsOptions: receiptItemsOptions
  }
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "自动带出退款：未选择原支出",
  args: {
    itemsOptions: pendingRefundOptions,
    suggestionsMerchantId: "seven",
    suggestions: {
      automaticCategoryIds: ["refund-system"],
      recommendedAccountIds: ["paypay"],
      quickAmounts: []
    }
  },
  play: async ({
    canvasElement
  }) => {
    await enterReceipt(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByRole("button", {
      name: "第1条退款明细：选择原支出"
    })).toBeVisible();
    await expect(body.getByText("还没选原支出")).toBeVisible();
  }
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  name: "自动带出退款：未选原支出点保存后",
  args: AutomaticRefundPending.args,
  play: async ({
    canvasElement
  }) => {
    await enterReceipt(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await body.findByRole("button", {
      name: "第1条退款明细：选择原支出"
    });
    await userEvent.click(body.getByRole("button", {
      name: "保存记账"
    }));
    await expect(body.getByRole("button", {
      name: "请为退款明细选择原支出"
    })).toBeVisible();
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  name: "只自动选付款账户：显示自动添加提示",
  args: {
    ...QuickEntry.args,
    itemsOptions: unselectedAccountItemsOptions,
    suggestions: {
      automaticCategoryIds: [],
      quickAmounts: [],
      recommendedAccountIds: ["paypay"]
    }
  }
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  play: ({
    canvasElement
  }) => enterReceipt(canvasElement, "星巴克"),
  name: "第一次去的商家：添加付款账户",
  args: {
    suggestionsMerchantId: "coffee",
    suggestions: {
      automaticCategoryIds: [],
      quickAmounts: [],
      recommendedAccountIds: []
    },
    itemsOptions: unselectedAccountItemsOptions
  }
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  name: "第一次去的商家：尝试保存后显示校验提示",
  args: FirstVisit.args,
  play: async ({
    canvasElement
  }) => {
    await enterReceipt(canvasElement, "星巴克");
    await userEvent.click(within(canvasElement.ownerDocument.body).getByRole("button", {
      name: "保存记账"
    }));
  }
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  name: "多账户已对上：可改账户与支付金额",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      initialItems: [{
        categoryId: "lunch",
        amount: "8000"
      }, {
        categoryId: "storage",
        amount: "2000"
      }],
      initialPayments: twoPayments
    }
  }
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  name: "纯收入：多账户收款已对上",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      initialItems: [{
        categoryId: "points",
        amount: "10000"
      }],
      initialPayments: twoPayments
    }
  }
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  ...MultiAccountIncome,
  name: "纯收入多账户：新增明细默认选中收入分类",
  play: async ({
    canvasElement
  }) => {
    await clickButton(canvasElement, "添加明细");
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByRole("button", {
      name: /积分返还/,
      pressed: true
    })).toBeInTheDocument();
  }
}`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  ...MultiAccountBalanced,
  name: "新增明细：滚动到大分类并点选小分类",
  play: async ({
    canvasElement
  }) => {
    await clickButton(canvasElement, "添加明细");
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("button", {
      name: /日用品/
    }));
    await userEvent.click(await body.findByRole("button", {
      name: /收纳/
    }));
    await expect(await body.findByRole("button", {
      name: /收纳/,
      pressed: true
    })).toBeInTheDocument();
  }
}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: "收支混合：只允许一个账户",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      initialItems: [{
        categoryId: "lunch",
        amount: "8000"
      }, {
        categoryId: "points",
        amount: "100"
      }]
    }
  }
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "多账户：添加付款账户抽屉",
  args: {
    ...MultiAccountBalanced.args,
    suggestionsMerchantId: "seven",
    suggestions: {
      automaticCategoryIds: [],
      quickAmounts: [],
      recommendedAccountIds: ["paypay", "cash"]
    }
  },
  play: async ({
    canvasElement
  }) => {
    await clickButton(canvasElement, "添加付款账户");
    const drawer = within(await within(canvasElement.ownerDocument.body).findByRole("radiogroup", {
      name: "收支账户"
    }));
    await expect(drawer.getByRole("radio", {
      name: "乐天银行 JPY"
    })).toBeInTheDocument();
    await expect(drawer.queryByRole("alert")).not.toBeInTheDocument();
  }
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: "多账户未对上（差额、保存时提示）",
  args: {
    ...MultiAccountBalanced.args,
    itemsOptions: {
      ...receiptItemsOptions,
      initialItems: [{
        categoryId: "lunch",
        amount: "8000"
      }, {
        categoryId: "storage",
        amount: "1500"
      }],
      initialPayments: twoPayments
    }
  }
}`,...A.parameters?.docs?.source}}},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  name: "单账户：支付金额为纯文字"
}`,...j.parameters?.docs?.source}}},M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  name: "多组小计：长名称、大金额与仅大分类",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      categoryOptions: [...receiptItemsOptions.categoryOptions, {
        id: "personal-care",
        name: "🧴 洗护用品",
        parentId: "daily",
        parentName: "🛒 日用杂货",
        type: "expense"
      }, {
        id: "gifts",
        name: "🎁 节日与人情往来礼品及伴手礼",
        parentId: "social",
        parentName: "🧧 人情往来",
        type: "expense"
      }, {
        id: "food",
        name: "🍽️ 饮食",
        parentId: null,
        parentName: null,
        type: "expense"
      }],
      initialItems: [{
        categoryId: "lunch",
        amount: "8000"
      }, {
        categoryId: "personal-care",
        amount: "12345678"
      }, {
        categoryId: "gifts",
        amount: "12345678"
      }, {
        categoryId: "points",
        amount: "100"
      }, {
        categoryId: "food",
        amount: "1200"
      }]
    }
  }
}`,...M.parameters?.docs?.source}}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  name: "单组无小计，未选分类的明细排在分组之后",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      initialItems: [{
        categoryId: "",
        amount: "200"
      }, {
        categoryId: "lunch",
        amount: "680"
      }]
    }
  }
}`,...N.parameters?.docs?.source}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  name: "样式 ④：自动添加提示与多组间距（默认主题）",
  args: {
    ...QuickEntry.args,
    suggestions: {
      ...receiptSuggestions,
      automaticCategoryIds: ["lunch", "coffee", "points"],
      recommendedAccountIds: ["paypay"]
    },
    itemsOptions: {
      ...receiptItemsOptions,
      categoryOptions: receiptItemsOptions.categoryOptions.map(category => category.id === "coffee" ? {
        ...category,
        parentId: "food",
        parentName: "🍽️ 饮食"
      } : category)
    }
  }
}`,...P.parameters?.docs?.source}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  ...GroupedWithAutomaticNotice,
  name: "样式 ④：自动添加提示与多组间距（樱花主题）",
  parameters: {
    userTheme: {
      initialThemeKey: "sakuraStory"
    }
  }
}`,...F.parameters?.docs?.source}}},I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  name: "待报销明细与收支混合的单账户说明",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      initialItems: [{
        categoryId: "lunch",
        amount: "1200",
        specialStatus: "pendingReimbursement"
      }, {
        categoryId: "points",
        amount: "100"
      }]
    }
  }
}`,...I.parameters?.docs?.source}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "样式 ④：组内与组末都有次排时的间距",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      initialItems: [{
        categoryId: "lunch",
        amount: "1200",
        specialStatus: "pendingReimbursement"
      }, {
        categoryId: "lunch",
        amount: "800"
      }, {
        categoryId: "storage",
        amount: "12.55"
      }, {
        categoryId: "points",
        amount: "100"
      }]
    }
  }
}`,...L.parameters?.docs?.source}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "被其他记录退款 / 报销：合计显示净额与已退款、已报销",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      initialItems: offsetItems
    }
  }
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "只读（#962）：没有铅笔、×、可点金额与保存按钮",
  render: () => <ReadOnlyReceipt itemsOptions={{
    ...receiptItemsOptions,
    initialItems: [...offsetItems, {
      categoryId: "points",
      amount: "100"
    }]
  }} note="退了一部分，剩下的公司报销" />
}`,...B.parameters?.docs?.source}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "付款账户行点击：账户选择抽屉",
  play: ({
    canvasElement
  }) => clickButton(canvasElement, "更换支付账户 1")
}`,...V.parameters?.docs?.source}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "删除账户后重新选择：没有选中项",
  play: async ({
    canvasElement
  }) => {
    await clickButton(canvasElement, "删除支付账户 1");
    await clickButton(canvasElement, "添加付款账户");
  }
}`,...H.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "换成不同币种的账户：不再弹确认框",
  play: async ({
    canvasElement
  }) => {
    await clickButton(canvasElement, "更换支付账户 1");
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole("radio", {
      name: "招商银行卡 CNY"
    }));
  }
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  name: "明细两排：首排真实金额、次排小数位超出提示",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      // ฿12.55 换成 JPY 账户后金额不换算，保留 12.55。
      initialItems: [{
        categoryId: "lunch",
        amount: "12.55"
      }, {
        categoryId: "storage",
        amount: "2000"
      }]
    }
  }
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "多账户：点金额打开金额键盘（输入中小票金额不变）",
  args: MultiAccountUnbalanced.args,
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await clickButton(canvasElement, "修改支付账户 2 金额：¥3,000");
    const keypad = await body.findByLabelText("金额计算器");
    await userEvent.click(within(keypad).getByRole("button", {
      name: "清空"
    }));
    await userEvent.click(within(keypad).getByRole("button", {
      name: "5"
    }));
    // 键盘里只是草稿，点「确定」前小票上的金额不变。
    await expect(body.getByRole("button", {
      name: "修改支付账户 2 金额：¥3,000",
      hidden: true
    })).toBeInTheDocument();
  }
}`,...G.parameters?.docs?.source}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  name: "编辑备注：自动聚焦且只显示抽屉标题",
  play: async ({
    canvasElement
  }) => {
    await clickButton(canvasElement, /^修改备注：/);
    await userEvent.type(within(canvasElement.ownerDocument.body).getByRole("textbox", {
      name: "备注"
    }), "和同事一起吃的午饭");
  }
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "编辑时间（日期展开、时刻保留秒）",
  play: ({
    canvasElement
  }) => clickButton(canvasElement, /^修改时间：/)
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "保存失败",
  args: {
    action: async () => ({
      error: "保存失败，请稍后重试。"
    })
  },
  play: ({
    canvasElement
  }) => clickButton(canvasElement, "保存记账")
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "保存中",
  args: {
    action: async () => new Promise(() => {})
  },
  play: SaveError.play
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "小票修改后关闭确认（保存并退出）",
  play: async ({
    canvasElement
  }) => {
    await clickButton(canvasElement, /^修改备注：/);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(body.getByRole("textbox", {
      name: "备注"
    }), "临时备注");
    await userEvent.click(body.getByRole("button", {
      name: "完成"
    }));
    await userEvent.click(await body.findByRole("button", {
      name: "关闭记账"
    }));
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "退款小票 · 抵消支出与倒赚",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      initialItems: [{
        amount: "1980",
        businessNetAmount: "1000",
        categoryId: "points",
        businessStatus: {
          incomeLinkRole: "refund",
          offsetComposition: {
            refundAmount: "0",
            reimbursementAmount: "0"
          },
          settlementStatus: null
        }
      }]
    }
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "跨币种报销小票 · 折算与整笔抵消",
  render: () => <ReadOnlyReceipt note="" itemsOptions={{
    ...receiptItemsOptions,
    categoryOptions: [...receiptItemsOptions.categoryOptions, {
      id: "reimbursement-system",
      name: "报销",
      parentId: "special-income",
      parentName: "特殊收入",
      systemKey: "reimbursement",
      type: "income"
    }],
    initialPayments: [{
      accountId: "cny",
      amount: null
    }],
    initialItems: [{
      id: "11471000-0000-4000-8000-000000000011",
      amount: "84.00",
      businessNetAmount: "0",
      categoryId: "reimbursement-system",
      reimbursementCandidate: {
        id: "11471000-0000-4000-8000-000000000001",
        transactionRecordId: "11472000-0000-4000-8000-000000000001",
        transactionAt: "2026-11-19T09:00:00+09:00",
        merchantId: "amazon",
        categoryName: "键盘",
        parentCategoryName: "数码",
        accountId: "paypay",
        accountCurrency: "JPY",
        amount: "2000",
        refundedAmount: "0",
        remainingRefundableAmount: "0"
      },
      savedLinkAllocation: {
        actualTargetAmount: "2000",
        foldedBackAmount: "84.00",
        convertedAmount: "2000",
        incomeCurrency: "CNY",
        targetCurrency: "JPY",
        rate: 23.8124,
        rateDate: "2026-11-20"
      }
    }]
  }} />,
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText(/^抵消原支出 .*2,000$/)).toBeVisible();
    await expect(body.queryByText(/抵消原支出 .*（折/)).not.toBeInTheDocument();
    await expect(body.queryByText(/倒赚/)).not.toBeInTheDocument();
  }
}`,...Q.parameters?.docs?.source}}},$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  name: "原支出小票 · 已报销 CNY 折成 JPY",
  render: () => <ReadOnlyReceipt note="" itemsOptions={{
    ...receiptItemsOptions,
    initialItems: [{
      amount: "2000",
      businessNetAmount: "0",
      categoryId: "storage",
      reimbursementAmount: "2000",
      crossCurrencyOffsets: [{
        kind: "reimbursement",
        incomeAmount: "84.00",
        incomeCurrency: "CNY",
        convertedAmount: "2000",
        targetCurrency: "JPY"
      }]
    }]
  }} />
}`,...$.parameters?.docs?.source}}},me=`SuggestionsLoading.QuickEntry.AutomaticRefundPending.AutomaticRefundPendingAfterSave.AutomaticAccountOnly.FirstVisit.FirstVisitAfterSave.MultiAccountBalanced.MultiAccountIncome.MultiAccountIncomeAddItem.AddItemGroupSwitch.MixedPayment.MultiAccountAddPayment.MultiAccountUnbalanced.SingleAccount.GroupedCategories.SingleCategory.GroupedWithAutomaticNotice.GroupedWithAutomaticNoticeSakura.ItemTags.GroupedSublines.OffsetNetTotal.ReadOnly.AccountPicker.AccountPickerAfterRemoval.CurrencySwitchWithoutConfirmation1147.ExcessDecimals.PaymentAmountKeypad.NoteEditor.TimeEditor.SaveError.Saving.Abandon.RefundReceiptWithSurplus.CrossCurrencyReimbursementReceipt1147.CrossCurrencyOriginalExpenseReceipt1147`.split(`.`)}))();export{X as Abandon,V as AccountPicker,H as AccountPickerAfterRemoval,D as AddItemGroupSwitch,x as AutomaticAccountOnly,y as AutomaticRefundPending,b as AutomaticRefundPendingAfterSave,$ as CrossCurrencyOriginalExpenseReceipt1147,Q as CrossCurrencyReimbursementReceipt1147,U as CurrencySwitchWithoutConfirmation1147,W as ExcessDecimals,S as FirstVisit,C as FirstVisitAfterSave,M as GroupedCategories,L as GroupedSublines,P as GroupedWithAutomaticNotice,F as GroupedWithAutomaticNoticeSakura,I as ItemTags,O as MixedPayment,k as MultiAccountAddPayment,w as MultiAccountBalanced,T as MultiAccountIncome,E as MultiAccountIncomeAddItem,A as MultiAccountUnbalanced,K as NoteEditor,z as OffsetNetTotal,G as PaymentAmountKeypad,v as QuickEntry,B as ReadOnly,Z as RefundReceiptWithSurplus,J as SaveError,Y as Saving,j as SingleAccount,N as SingleCategory,_ as SuggestionsLoading,q as TimeEditor,me as __namedExportsOrder,fe as default};