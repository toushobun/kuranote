import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,t as n}from"./translate-4UYEZLAr.js";import{n as r,r as i}from"./transactionStepFlow-ByhBxmp1.js";import{a,i as o,n as s,r as c}from"./transactionStepFlowStoryUtils-B3wjaY--.js";import{n as l,t as u}from"./NewTransactionStepFlow-CXSiIRAQ.js";import{n as d,o as f}from"./transactionReceipt-BJ7itIN6.js";async function p({canvasElement:e}){let t=await c(e);await _.click((await t.findAllByRole(`button`,{name:`新增商家`}))[0])}async function m({canvasElement:e}){let t=await c(e);await _.click((await t.findAllByRole(`button`,{name:`7-Eleven`}))[0]),await _.click(await t.findByRole(`button`,{name:`添加付款账户`})),await _.click(await t.findByRole(`button`,{name:`新增账户`}))}async function h(e,n){n===`merchant`?await p(e):await m(e);let r=v(e.canvasElement.ownerDocument.body),i=await r.findByLabelText(n===`merchant`?/商家名称/:/账户名称/);await _.type(i,n===`merchant`?`全家`:`家庭现金`),n===`account`&&await _.click(r.getByRole(`radio`,{name:`现金`})),await _.click(r.getByRole(`button`,{name:n===`merchant`?`保存商家`:`保存账户`}));let a=await r.findByRole(`status`);await g(a).toHaveTextContent(n===`merchant`?t(`transactionStepFlow.flow.merchantCreated`,{name:`全家`}):t(`transactionStepFlow.flow.accountCreated`,{name:`家庭现金`})),await g(a).toBeVisible(),await g(a.closest(`.MuiSnackbar-root`)?.parentElement).toBe(e.canvasElement.ownerDocument.body)}var g,_,v,y,b,x,S,C,w,T;e((()=>{n(),l(),s(),d(),i(),{expect:g,userEvent:_,within:v}=__STORYBOOK_MODULE_TEST__,y={title:`Organisms/Transactions/ReceiptCreationProvider`,component:u,decorators:[...a,o],args:{action:async()=>({}),accountOptions:r.accounts,addPresetsAction:async()=>({}),categoryOptions:f.categoryOptions,frequentMerchants:r.frequentMerchants,ledgerId:`ledger-1`,loadPresetsAction:async()=>({}),merchantOptions:r.merchants,merchantTags:r.merchantTags,multiAccountPaymentEnabled:!0,transactionItemSpecialStatusEnabled:!1}},b={name:`全屏新增商家`,play:p},x={name:`全屏新增账户`,play:m},S={name:`新增商家后选中`,play:e=>h(e,`merchant`)},C={name:`新增账户后选中`,play:e=>h(e,`account`)},w={name:`全屏商家关闭时确认只覆盖当前层`,play:async e=>{await p(e);let n=v(e.canvasElement.ownerDocument.body);await _.type(await n.findByLabelText(/商家名称/),`商家草稿`),await _.click(n.getByRole(`button`,{name:t(`transactionStepFlow.flow.creationClose`)}));let r=await n.findByRole(`dialog`,{name:`尚未保存`});await g(r).toBeVisible(),await g(r.closest(`.MuiDialog-root`)?.parentElement).toBe(e.canvasElement.ownerDocument.body)}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  name: "全屏新增商家",
  play: openMerchant
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  name: "全屏新增账户",
  play: openAccount
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  name: "新增商家后选中",
  play: context => saveCreation(context, "merchant")
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  name: "新增账户后选中",
  play: context => saveCreation(context, "account")
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  name: "全屏商家关闭时确认只覆盖当前层",
  play: async context => {
    await openMerchant(context);
    const body = within(context.canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByLabelText(/商家名称/), "商家草稿");
    await userEvent.click(body.getByRole("button", {
      name: translate("transactionStepFlow.flow.creationClose")
    }));
    const confirmation = await body.findByRole("dialog", {
      name: "尚未保存"
    });
    await expect(confirmation).toBeVisible();
    await expect(confirmation.closest(".MuiDialog-root")?.parentElement).toBe(context.canvasElement.ownerDocument.body);
  }
}`,...w.parameters?.docs?.source}}},T=[`MerchantDialog`,`AccountDialog`,`MerchantSaved`,`AccountSaved`,`MerchantUnsavedConfirmation`]}))();export{x as AccountDialog,C as AccountSaved,b as MerchantDialog,S as MerchantSaved,w as MerchantUnsavedConfirmation,T as __namedExportsOrder,y as default};