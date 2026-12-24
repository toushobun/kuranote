import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,r}from"./transactionStepFlow-Dwf7qvCN.js";import{a as ee,n as te,r as ne,t as re}from"./transactionStepFlowStoryUtils-DXn9grQc.js";import{c as ie,l as ae,s as oe,u as se}from"./useReceiptMerchantPicker-M3Y31BOR.js";import{n as ce,t as le}from"./TransactionStepFlow-BwMV8HJk.js";import{i,l as a,n as ue,o as de,r as o,s as fe,t as pe}from"./transactionReceipt-CvVO6gVv.js";function s({itemsOptions:e,note:t}){let r={items:e.initialItems??[],merchantId:`seven`,note:t,payments:e.initialPayments??[{accountId:`paypay`,amount:null}],transactionAt:``,type:`expense`},ee=ie({accountOptions:n.accounts,categoryOptions:e.categoryOptions,initialValues:r,merchantOptions:n.merchants});return(0,me.jsx)(ae,{...e,readOnly:!0,form:ee,accountOptions:n.accounts,amountItemId:null,onAmountItemChange:()=>{},action:()=>{},saving:!1,onMerchantClick:()=>{},onAccountSelect:()=>{}})}var me,he=e((()=>{me=t(),se(),oe(),r(),s.__docgenInfo={description:`只读小票（#962）的测试 / Storybook 外壳：已选 7-Eleven，明细与付款按参数预填。`,methods:[],displayName:`ReadOnlyReceipt`,props:{itemsOptions:{required:!0,tsType:{name:`ItemsStepOptions`},description:``},note:{required:!0,tsType:{name:`string`},description:``}}}}));async function c(e,t=`7-Eleven`){let n=p(e.ownerDocument.body);n.queryByRole(`button`,{name:`修改商家：请选择商家`})&&(await ne(e),await f.click(n.getAllByRole(`button`,{name:t})[0]),await n.findByRole(`button`,{name:`保存记账`}))}async function l(e,t){return await c(e),f.click(p(e.ownerDocument.body).getByRole(`button`,{name:t}))}var u,d,f,p,ge,m,h,g,_e,_,v,y,b,x,S,C,w,T,E,D,O,k,A,j,M,N,P,F,I,L,R,z,B,V,H,U,W,G,K,q,J,Y,X,Z,Q,$,ve;e((()=>{u=t(),ce(),te(),r(),he(),ue(),{expect:d,userEvent:f,within:p}=__STORYBOOK_MODULE_TEST__,ge={title:`Organisms/Transactions/TransactionConfirmStep`,component:le,decorators:ee,args:{...n,...o,itemsOptions:{...o.itemsOptions,...i}},render:e=>(0,u.jsx)(le,{...e,itemsOptions:{...e.itemsOptions,categoryOptions:e.itemsOptions?.categoryOptions??[],initialPayments:e.itemsOptions?.initialPayments??o.itemsOptions?.initialPayments}}),play:({canvasElement:e})=>c(e),parameters:{viewport:{defaultViewport:`mobile2`}}},m={...i,initialPayments:[{accountId:``,amount:null}]},h={name:`首次选商家：明细与付款账户读取中`,args:{itemsOptions:{...m,initialItems:[]},suggestionsMerchantId:`coffee`,suggestions:void 0},play:async({canvasElement:e})=>{await c(e),await re(e)}},g={name:`自动明细待输入：整行可编辑，金额独立编辑`,args:{suggestionsMerchantId:`seven`,suggestions:{...de,recommendedAccountIds:[`paypay`]},itemsOptions:i}},_e={...i,initialItems:[],categoryOptions:[...i.categoryOptions,{id:`refund-system`,name:`退款`,parentId:`special-income`,parentName:`特殊收入`,systemKey:`refund`,type:`income`}]},_={name:`自动带出退款：未选择原支出`,args:{itemsOptions:_e,suggestionsMerchantId:`seven`,suggestions:{automaticCategoryIds:[`refund-system`],recommendedAccountIds:[`paypay`],quickAmounts:[]}},play:async({canvasElement:e})=>{await c(e);let t=p(e.ownerDocument.body);await d(await t.findByRole(`button`,{name:`第1条退款明细：选择原支出`})).toBeVisible(),await d(t.getByText(`还没选原支出`)).toBeVisible()}},v={name:`自动带出退款：未选原支出点保存后`,args:_.args,play:async({canvasElement:e})=>{await c(e);let t=p(e.ownerDocument.body);await t.findByRole(`button`,{name:`第1条退款明细：选择原支出`}),await f.click(t.getByRole(`button`,{name:`保存记账`})),await d(t.getByRole(`button`,{name:`请为退款明细选择原支出`})).toBeVisible()}},y={name:`只自动选付款账户：显示自动添加提示`,args:{...g.args,itemsOptions:m,suggestions:{automaticCategoryIds:[],quickAmounts:[],recommendedAccountIds:[`paypay`]}}},b={play:({canvasElement:e})=>c(e,`星巴克`),name:`第一次去的商家：添加付款账户`,args:{suggestionsMerchantId:`coffee`,suggestions:{automaticCategoryIds:[],quickAmounts:[],recommendedAccountIds:[]},itemsOptions:m}},x={name:`第一次去的商家：尝试保存后显示校验提示`,args:b.args,play:async({canvasElement:e})=>{await c(e,`星巴克`),await f.click(p(e.ownerDocument.body).getByRole(`button`,{name:`保存记账`}))}},S={name:`多账户已对上：可改账户与支付金额`,args:{itemsOptions:{...i,initialItems:[{categoryId:`lunch`,amount:`8000`},{categoryId:`storage`,amount:`2000`}],initialPayments:a}}},C={name:`纯收入：多账户收款已对上`,args:{itemsOptions:{...i,initialItems:[{categoryId:`points`,amount:`10000`}],initialPayments:a}}},w={...C,name:`纯收入多账户：新增明细默认选中收入分类`,play:async({canvasElement:e})=>{await l(e,`添加明细`),await d(await p(e.ownerDocument.body).findByRole(`button`,{name:/积分返还/,pressed:!0})).toBeInTheDocument()}},T={...S,name:`新增明细：滚动到大分类并点选小分类`,play:async({canvasElement:e})=>{await l(e,`添加明细`);let t=p(e.ownerDocument.body);await f.click(await t.findByRole(`button`,{name:/日用品/})),await f.click(await t.findByRole(`button`,{name:/收纳/})),await d(await t.findByRole(`button`,{name:/收纳/,pressed:!0})).toBeInTheDocument()}},E={name:`收支混合：只允许一个账户`,args:{itemsOptions:{...i,initialItems:[{categoryId:`lunch`,amount:`8000`},{categoryId:`points`,amount:`100`}]}}},D={name:`多账户：添加付款账户抽屉`,args:{...S.args,suggestionsMerchantId:`seven`,suggestions:{automaticCategoryIds:[],quickAmounts:[],recommendedAccountIds:[`paypay`,`cash`]}},play:async({canvasElement:e})=>{await l(e,`添加付款账户`);let t=p(await p(e.ownerDocument.body).findByRole(`radiogroup`,{name:`收支账户`}));await d(t.getByRole(`radio`,{name:`乐天银行 JPY`})).toBeInTheDocument(),await d(t.queryByRole(`alert`)).not.toBeInTheDocument()}},O={name:`多账户未对上（差额、保存时提示）`,args:{...S.args,itemsOptions:{...i,initialItems:[{categoryId:`lunch`,amount:`8000`},{categoryId:`storage`,amount:`1500`}],initialPayments:a}}},k={name:`单账户：支付金额为纯文字`},A={name:`多组小计：长名称、大金额与仅大分类`,args:{itemsOptions:{...i,categoryOptions:[...i.categoryOptions,{id:`personal-care`,iconName:`toiletries`,name:`洗护用品`,parentIconName:`groceries`,parentId:`daily`,parentName:`日用杂货`,type:`expense`},{id:`gifts`,iconName:`social-gift`,name:`节日与人情往来礼品及伴手礼`,parentIconName:`gift`,parentId:`social`,parentName:`人情往来`,type:`expense`},{id:`food`,iconName:`dining`,name:`饮食`,parentId:null,parentName:null,type:`expense`}],initialItems:[{categoryId:`lunch`,amount:`8000`},{categoryId:`personal-care`,amount:`12345678`},{categoryId:`gifts`,amount:`12345678`},{categoryId:`points`,amount:`100`},{categoryId:`food`,amount:`1200`}]}}},j={name:`单组无小计，未选分类的明细排在分组之后`,args:{itemsOptions:{...i,initialItems:[{categoryId:``,amount:`200`},{categoryId:`lunch`,amount:`680`}]}}},M={name:`样式 ④：自动添加提示与多组间距（默认主题）`,args:{...g.args,suggestions:{...de,automaticCategoryIds:[`lunch`,`coffee`,`points`],recommendedAccountIds:[`paypay`]},itemsOptions:{...i,categoryOptions:i.categoryOptions.map(e=>e.id===`coffee`?{...e,parentId:`food`,parentName:`饮食`}:e)}}},N={...M,name:`样式 ④：自动添加提示与多组间距（樱花主题）`,parameters:{userTheme:{initialThemeKey:`sakuraStory`}}},P={name:`待报销明细与收支混合的单账户说明`,args:{itemsOptions:{...i,initialItems:[{categoryId:`lunch`,amount:`1200`,specialStatus:`pendingReimbursement`},{categoryId:`points`,amount:`100`}]}}},F={name:`样式 ④：组内与组末都有次排时的间距`,args:{itemsOptions:{...i,initialItems:[{categoryId:`lunch`,amount:`1200`,specialStatus:`pendingReimbursement`},{categoryId:`lunch`,amount:`800`},{categoryId:`storage`,amount:`12.55`},{categoryId:`points`,amount:`100`}]}}},I=[{categoryId:`lunch`,amount:`10000`,businessNetAmount:`5000`,refundedAmount:`3000`,reimbursementAmount:`2000`}],L={name:`被其他记录退款 / 报销：合计显示净额与已退款、已报销`,args:{itemsOptions:{...i,initialItems:I}}},R={name:`合计改大（#1414）：差额自动记成「税费」明细`,args:{itemsOptions:fe},play:async({canvasElement:e})=>{await c(e);let t=p(e.ownerDocument.body);await l(e,`修改合计：¥1,000`);let n=await t.findByLabelText(`金额计算器`);for(let e of[`加`,`8`,`0`,`确定`])await f.click(p(n).getByRole(`button`,{name:e}));await d(await t.findByRole(`button`,{name:`修改合计：¥1,080`})).toBeInTheDocument()}},z={name:`只读（#962）：没有铅笔、×、可点金额与保存按钮`,render:()=>(0,u.jsx)(s,{itemsOptions:{...i,initialItems:[...I,{categoryId:`points`,amount:`100`}]},note:`退了一部分，剩下的公司报销`})},B={name:`付款账户行点击：账户选择抽屉`,play:({canvasElement:e})=>l(e,`更换支付账户 1`)},V={name:`删除账户后重新选择：没有选中项`,play:async({canvasElement:e})=>{await l(e,`删除支付账户 1`),await l(e,`添加付款账户`)}},H={name:`换成不同币种的账户：不再弹确认框`,play:async({canvasElement:e})=>{await l(e,`更换支付账户 1`),await f.click(await p(e.ownerDocument.body).findByRole(`radio`,{name:`招商银行卡 CNY`}))}},U={name:`明细两排：首排真实金额、次排小数位超出提示`,args:{itemsOptions:{...i,initialItems:[{categoryId:`lunch`,amount:`12.55`},{categoryId:`storage`,amount:`2000`}]}}},W={name:`多账户：点金额打开金额键盘（输入中小票金额不变）`,args:O.args,play:async({canvasElement:e})=>{let t=p(e.ownerDocument.body);await l(e,`修改支付账户 2 金额：¥3,000`);let n=await t.findByLabelText(`金额计算器`);await f.click(p(n).getByRole(`button`,{name:`清空`})),await f.click(p(n).getByRole(`button`,{name:`5`})),await d(t.getByRole(`button`,{name:`修改支付账户 2 金额：¥3,000`,hidden:!0})).toBeInTheDocument()}},G={name:`编辑备注：自动聚焦且只显示抽屉标题`,play:async({canvasElement:e})=>{await l(e,/^修改备注：/),await f.type(p(e.ownerDocument.body).getByRole(`textbox`,{name:`备注`}),`和同事一起吃的午饭`)}},K={name:`编辑时间（日期展开、时刻保留秒）`,play:({canvasElement:e})=>l(e,/^修改时间：/)},q={name:`保存失败`,args:{action:async()=>({error:`保存失败，请稍后重试。`})},play:({canvasElement:e})=>l(e,`保存记账`)},J={name:`保存中`,args:{action:async()=>new Promise(()=>{})},play:q.play},Y={name:`小票修改后关闭确认（保存并退出）`,play:async({canvasElement:e})=>{await l(e,/^修改备注：/);let t=p(e.ownerDocument.body);await f.type(t.getByRole(`textbox`,{name:`备注`}),`临时备注`),await f.click(t.getByRole(`button`,{name:`完成`})),await f.click(await t.findByRole(`button`,{name:`关闭记账`}))}},X={name:`退款小票 · 抵消支出与倒赚`,args:{itemsOptions:{...i,initialItems:[{amount:`1980`,businessNetAmount:`1000`,categoryId:`points`,businessStatus:{incomeLinkRole:`refund`,offsetComposition:{refundAmount:`0`,reimbursementAmount:`0`},settlementStatus:null}}]}}},Z={name:`跨币种报销小票 · 折算与整笔抵消`,render:()=>(0,u.jsx)(s,{note:``,itemsOptions:pe()}),play:async({canvasElement:e})=>{let t=p(e.ownerDocument.body);await d(await t.findByText(/^抵消原支出 .*2,000$/)).toBeVisible(),await d(t.queryByText(/抵消原支出 .*（折/)).not.toBeInTheDocument(),await d(t.queryByText(/倒赚/)).not.toBeInTheDocument()}},Q={name:`跨币种报销小票 · 超出剩余仍计倒赚`,render:()=>(0,u.jsx)(s,{note:``,itemsOptions:pe(!0)}),play:async({canvasElement:e})=>{let t=p(e.ownerDocument.body);await d(await t.findByText(/抵消原支出 .*2,000（折 .*83.99）/)).toBeVisible(),await d(t.getByText(/倒赚 .*1.01/,{selector:`.MuiChip-label`})).toBeVisible()}},$={name:`原支出小票 · 已报销 CNY 折成 JPY`,render:()=>(0,u.jsx)(s,{note:``,itemsOptions:{...i,initialItems:[{amount:`2000`,businessNetAmount:`0`,categoryId:`storage`,reimbursementAmount:`2000`,crossCurrencyOffsets:[{kind:`reimbursement`,incomeAmount:`84.00`,incomeCurrency:`CNY`,convertedAmount:`2000`,targetCurrency:`JPY`}]}]}})},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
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
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "自动明细待输入：整行可编辑，金额独立编辑",
  args: {
    suggestionsMerchantId: "seven",
    suggestions: {
      ...receiptSuggestions,
      recommendedAccountIds: ["paypay"]
    },
    itemsOptions: receiptItemsOptions
  }
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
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
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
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
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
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
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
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
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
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
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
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
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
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
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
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
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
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
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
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
}`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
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
}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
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
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "单账户：支付金额为纯文字"
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: "多组小计：长名称、大金额与仅大分类",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      categoryOptions: [...receiptItemsOptions.categoryOptions, {
        id: "personal-care",
        iconName: "toiletries",
        name: "洗护用品",
        parentIconName: "groceries",
        parentId: "daily",
        parentName: "日用杂货",
        type: "expense"
      }, {
        id: "gifts",
        iconName: "social-gift",
        name: "节日与人情往来礼品及伴手礼",
        parentIconName: "gift",
        parentId: "social",
        parentName: "人情往来",
        type: "expense"
      }, {
        id: "food",
        iconName: "dining",
        name: "饮食",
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
}`,...A.parameters?.docs?.source}}},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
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
}`,...j.parameters?.docs?.source}}},M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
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
        parentName: "饮食"
      } : category)
    }
  }
}`,...M.parameters?.docs?.source}}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  ...GroupedWithAutomaticNotice,
  name: "样式 ④：自动添加提示与多组间距（樱花主题）",
  parameters: {
    userTheme: {
      initialThemeKey: "sakuraStory"
    }
  }
}`,...N.parameters?.docs?.source}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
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
}`,...P.parameters?.docs?.source}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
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
}`,...F.parameters?.docs?.source}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "被其他记录退款 / 报销：合计显示净额与已退款、已报销",
  args: {
    itemsOptions: {
      ...receiptItemsOptions,
      initialItems: offsetItems
    }
  }
}`,...L.parameters?.docs?.source}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "合计改大（#1414）：差额自动记成「税费」明细",
  args: {
    itemsOptions: receiptTaxItemsOptions
  },
  play: async ({
    canvasElement
  }) => {
    await enterReceipt(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await clickButton(canvasElement, "修改合计：¥1,000");
    const keypad = await body.findByLabelText("金额计算器");
    for (const key of ["加", "8", "0", "确定"]) {
      await userEvent.click(within(keypad).getByRole("button", {
        name: key
      }));
    }
    await expect(await body.findByRole("button", {
      name: "修改合计：¥1,080"
    })).toBeInTheDocument();
  }
}`,...R.parameters?.docs?.source}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "只读（#962）：没有铅笔、×、可点金额与保存按钮",
  render: () => <ReadOnlyReceipt itemsOptions={{
    ...receiptItemsOptions,
    initialItems: [...offsetItems, {
      categoryId: "points",
      amount: "100"
    }]
  }} note="退了一部分，剩下的公司报销" />
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "付款账户行点击：账户选择抽屉",
  play: ({
    canvasElement
  }) => clickButton(canvasElement, "更换支付账户 1")
}`,...B.parameters?.docs?.source}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "删除账户后重新选择：没有选中项",
  play: async ({
    canvasElement
  }) => {
    await clickButton(canvasElement, "删除支付账户 1");
    await clickButton(canvasElement, "添加付款账户");
  }
}`,...V.parameters?.docs?.source}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "换成不同币种的账户：不再弹确认框",
  play: async ({
    canvasElement
  }) => {
    await clickButton(canvasElement, "更换支付账户 1");
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole("radio", {
      name: "招商银行卡 CNY"
    }));
  }
}`,...H.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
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
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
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
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "编辑备注：自动聚焦且只显示抽屉标题",
  play: async ({
    canvasElement
  }) => {
    await clickButton(canvasElement, /^修改备注：/);
    await userEvent.type(within(canvasElement.ownerDocument.body).getByRole("textbox", {
      name: "备注"
    }), "和同事一起吃的午饭");
  }
}`,...G.parameters?.docs?.source}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  name: "编辑时间（日期展开、时刻保留秒）",
  play: ({
    canvasElement
  }) => clickButton(canvasElement, /^修改时间：/)
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "保存失败",
  args: {
    action: async () => ({
      error: "保存失败，请稍后重试。"
    })
  },
  play: ({
    canvasElement
  }) => clickButton(canvasElement, "保存记账")
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "保存中",
  args: {
    action: async () => new Promise(() => {})
  },
  play: SaveError.play
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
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
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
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
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "跨币种报销小票 · 折算与整笔抵消",
  render: () => <ReadOnlyReceipt note="" itemsOptions={crossCurrencyReimbursementReceiptOptions()} />,
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText(/^抵消原支出 .*2,000$/)).toBeVisible();
    await expect(body.queryByText(/抵消原支出 .*（折/)).not.toBeInTheDocument();
    await expect(body.queryByText(/倒赚/)).not.toBeInTheDocument();
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "跨币种报销小票 · 超出剩余仍计倒赚",
  render: () => <ReadOnlyReceipt note="" itemsOptions={crossCurrencyReimbursementReceiptOptions(true)} />,
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText(/抵消原支出 .*2,000（折 .*83.99）/)).toBeVisible();
    await expect(body.getByText(/倒赚 .*1.01/, {
      selector: ".MuiChip-label"
    })).toBeVisible();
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
}`,...$.parameters?.docs?.source}}},ve=`SuggestionsLoading.QuickEntry.AutomaticRefundPending.AutomaticRefundPendingAfterSave.AutomaticAccountOnly.FirstVisit.FirstVisitAfterSave.MultiAccountBalanced.MultiAccountIncome.MultiAccountIncomeAddItem.AddItemGroupSwitch.MixedPayment.MultiAccountAddPayment.MultiAccountUnbalanced.SingleAccount.GroupedCategories.SingleCategory.GroupedWithAutomaticNotice.GroupedWithAutomaticNoticeSakura.ItemTags.GroupedSublines.OffsetNetTotal.ReceiptTotalTax.ReadOnly.AccountPicker.AccountPickerAfterRemoval.CurrencySwitchWithoutConfirmation1147.ExcessDecimals.PaymentAmountKeypad.NoteEditor.TimeEditor.SaveError.Saving.Abandon.RefundReceiptWithSurplus.CrossCurrencyReimbursementReceipt1147.CrossCurrencyReimbursementSurplus.CrossCurrencyOriginalExpenseReceipt1147`.split(`.`)}))();export{Y as Abandon,B as AccountPicker,V as AccountPickerAfterRemoval,T as AddItemGroupSwitch,y as AutomaticAccountOnly,_ as AutomaticRefundPending,v as AutomaticRefundPendingAfterSave,$ as CrossCurrencyOriginalExpenseReceipt1147,Z as CrossCurrencyReimbursementReceipt1147,Q as CrossCurrencyReimbursementSurplus,H as CurrencySwitchWithoutConfirmation1147,U as ExcessDecimals,b as FirstVisit,x as FirstVisitAfterSave,A as GroupedCategories,F as GroupedSublines,M as GroupedWithAutomaticNotice,N as GroupedWithAutomaticNoticeSakura,P as ItemTags,E as MixedPayment,D as MultiAccountAddPayment,S as MultiAccountBalanced,C as MultiAccountIncome,w as MultiAccountIncomeAddItem,O as MultiAccountUnbalanced,G as NoteEditor,L as OffsetNetTotal,W as PaymentAmountKeypad,g as QuickEntry,z as ReadOnly,R as ReceiptTotalTax,X as RefundReceiptWithSurplus,q as SaveError,J as Saving,k as SingleAccount,j as SingleCategory,h as SuggestionsLoading,K as TimeEditor,ve as __namedExportsOrder,ge as default};