import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,r as n}from"./transactionStepFlow-BNIJ5Kqf.js";import{a as r,i,n as a,r as o}from"./transactionStepFlowStoryUtils-BRREYqL0.js";import{n as s,t as c}from"./transactionLinkCandidateFixtures-DFmaeP3J.js";import{i as l,r as u}from"./transactionPhotoUpload-CPe4G7gK.js";import{n as d,t as f}from"./NewTransactionStepFlow-BGrnT8RW.js";import{a as p,n as m}from"./transactionReceipt-u8EQOPsA.js";var h,g,_=e((()=>{s(),m(),h={kind:`refund`,merchantId:`seven`,accountId:`paypay`,candidates:c.slice(0,2).map((e,t)=>({...e,id:`source-item-${t}`,accountId:`paypay`,merchantId:`seven`,merchantName:`7-Eleven`,transactionRecordId:`source-record`,categoryName:t===0?`旧午餐`:`旧咖啡`}))},g={...p,categoryOptions:[...p.categoryOptions,{id:`system-refund`,name:`退款`,parentId:`income`,parentName:`收入`,type:`income`,systemKey:`refund`},{id:`system-reimbursement`,name:`报销`,parentId:`income`,parentName:`收入`,type:`income`,systemKey:`reimbursement`}]}})),v,y,b,x,S,C,w,T,E,D,O,k,A,j;e((()=>{_(),l(),a(),m(),n(),d(),{expect:v,mocked:y,userEvent:b,within:x}=__STORYBOOK_MODULE_TEST__,S={title:`Templates/Transactions/NewTransactionStepFlow`,component:f,decorators:[...r,i],args:{action:async()=>({}),accountOptions:t.accounts,addPresetsAction:async()=>({}),categoryOptions:p.categoryOptions,frequentMerchants:t.frequentMerchants,ledgerId:`ledger-1`,loadPresetsAction:async()=>({}),merchantOptions:t.merchants,merchantTags:t.merchantTags,multiAccountPaymentEnabled:!0,transactionItemSpecialStatusEnabled:!1},parameters:{viewport:{defaultViewport:`mobile2`}}},C={name:`从商家记账（打开即空小票）`},w={name:`常用商家为空（含获取失败）`,args:{frequentMerchants:[]},play:async({canvasElement:e})=>{await o(e)}},T={name:`无记录商家（直接显示空小票）`,play:async({canvasElement:e})=>{let t=await o(e),n=await t.findByRole(`button`,{name:`新开商家`});await b.click(n);let r=await t.findByRole(`button`,{name:`添加明细`}),i=t.queryByText(`正在按习惯准备明细…`),a=t.queryByText(`正在读取常用账户…`);await v(r).toBeVisible(),await v(i).not.toBeInTheDocument(),await v(a).not.toBeInTheDocument()}},E={name:`账户周转（同一外框，可切回从商家记账）`,args:{initialMethod:`transfer`}},D={name:`切换方式后保留草稿`,play:async({canvasElement:e})=>{let t=x(e.ownerDocument.body),n=async e=>b.click(await t.findByRole(`button`,{name:e}));await n(`修改备注：添加备注`),await b.type(await t.findByRole(`textbox`,{name:`备注`}),`周末采购`),await n(`完成`),await n(`切换方式`),await n(`账户周转`),await n(`切换方式`),await n(`从商家记账`),await v(await t.findByRole(`button`,{name:`修改备注：周末采购`})).toBeVisible()}},O={name:`从旧记录退款：单明细与来源提示`,args:{offsetEntry:{...h,candidates:[h.candidates[0]]},categoryOptions:g.categoryOptions,transactionItemSpecialStatusEnabled:!0}},k={name:`从旧记录退款：多明细自动打开现有抽屉`,args:{offsetEntry:h,categoryOptions:g.categoryOptions,transactionItemSpecialStatusEnabled:!0}},A={name:`从旧记录退款：跨币种抵消与倒赚`,args:{offsetEntry:{...h,candidates:[h.candidates[0]]},categoryOptions:g.categoryOptions,transactionItemSpecialStatusEnabled:!0},beforeEach(){y(u).mockResolvedValue({rate:24.1298,rateDate:`2026-12-11`})},play:async({canvasElement:e})=>{let t=x(e.ownerDocument.body);await b.click(await t.findByRole(`button`,{name:`取消`})),await b.click(await t.findByRole(`button`,{name:`更换收款账户 1`})),await b.click(await t.findByRole(`radio`,{name:`招商银行卡 CNY`})),await v(await t.findByText(`抵消原支出 ¥3,280（折 ¥135.93）`)).toBeVisible(),await v(await t.findByText(`倒赚 ¥3,144.07`,{selector:`.MuiChip-label`})).toBeVisible(),await v(await t.findByRole(`button`,{name:`修改明细 1 金额：+ ¥3,280`})).toBeVisible()}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  name: "从商家记账（打开即空小票）"
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  name: "常用商家为空（含获取失败）",
  args: {
    frequentMerchants: []
  },
  play: async ({
    canvasElement
  }) => {
    await openMerchantStoryDrawer(canvasElement);
  }
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  name: "无记录商家（直接显示空小票）",
  play: async ({
    canvasElement
  }) => {
    const body = await openMerchantStoryDrawer(canvasElement);
    const merchant = await body.findByRole("button", {
      name: "新开商家"
    });
    await userEvent.click(merchant);
    const addItem = await body.findByRole("button", {
      name: "添加明细"
    });
    const itemsLoading = body.queryByText("正在按习惯准备明细…");
    const paymentsLoading = body.queryByText("正在读取常用账户…");
    await expect(addItem).toBeVisible();
    await expect(itemsLoading).not.toBeInTheDocument();
    await expect(paymentsLoading).not.toBeInTheDocument();
  }
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  name: "账户周转（同一外框，可切回从商家记账）",
  args: {
    initialMethod: "transfer"
  }
}`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "切换方式后保留草稿",
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    const click = async (name: string) => userEvent.click(await body.findByRole("button", {
      name
    }));
    await click("修改备注：添加备注");
    await userEvent.type(await body.findByRole("textbox", {
      name: "备注"
    }), "周末采购");
    await click("完成");
    await click("切换方式");
    await click("账户周转");
    await click("切换方式");
    await click("从商家记账");
    await expect(await body.findByRole("button", {
      name: "修改备注：周末采购"
    })).toBeVisible();
  }
}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: "从旧记录退款：单明细与来源提示",
  args: {
    offsetEntry: {
      ...offsetEntry,
      candidates: [offsetEntry.candidates[0]]
    },
    categoryOptions: offsetItemsOptions.categoryOptions,
    transactionItemSpecialStatusEnabled: true
  }
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "从旧记录退款：多明细自动打开现有抽屉",
  args: {
    offsetEntry,
    categoryOptions: offsetItemsOptions.categoryOptions,
    transactionItemSpecialStatusEnabled: true
  }
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: "从旧记录退款：跨币种抵消与倒赚",
  args: {
    offsetEntry: {
      ...offsetEntry,
      candidates: [offsetEntry.candidates[0]]
    },
    categoryOptions: offsetItemsOptions.categoryOptions,
    transactionItemSpecialStatusEnabled: true
  },
  beforeEach() {
    mocked(fetchDailyLinkExchangeRate).mockResolvedValue({
      rate: 24.1298,
      rateDate: "2026-12-11"
    });
  },
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("button", {
      name: "取消"
    }));
    await userEvent.click(await body.findByRole("button", {
      name: "更换收款账户 1"
    }));
    await userEvent.click(await body.findByRole("radio", {
      name: "招商银行卡 CNY"
    }));
    await expect(await body.findByText("抵消原支出 ¥3,280（折 ¥135.93）")).toBeVisible();
    await expect(await body.findByText("倒赚 ¥3,144.07", {
      selector: ".MuiChip-label"
    })).toBeVisible();
    await expect(await body.findByRole("button", {
      name: "修改明细 1 金额：+ ¥3,280"
    })).toBeVisible();
  }
}`,...A.parameters?.docs?.source}}},j=[`Default`,`NoFrequentMerchants`,`NewMerchantWithoutHistory`,`Transfer`,`RetainedDrafts`,`OffsetSingle`,`OffsetMultiple`,`OffsetCrossCurrency`]}))();export{C as Default,T as NewMerchantWithoutHistory,w as NoFrequentMerchants,A as OffsetCrossCurrency,k as OffsetMultiple,O as OffsetSingle,D as RetainedDrafts,E as Transfer,j as __namedExportsOrder,S as default};