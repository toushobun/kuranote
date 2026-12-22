import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./ConfirmDialogProvider-TLaOgupP.js";import{a as i,n as a}from"./merchants-CL__mPDT.js";import{n as o,t as s}from"./MerchantMergeSection-D1m17iVE.js";var c,l,u,d,f,p,m,h,g,_,v;e((()=>{c=t(),i(),n(),o(),{expect:l,userEvent:u,within:d}=__STORYBOOK_MODULE_TEST__,f={title:`Organisms/Merchants/MerchantMergeSection`,component:s,args:{loadOptionsAction:async()=>({mergeOptions:a()}),mergeAction:()=>{},mergePending:!1,mergeState:{},source:{displayName:`西松屋1`,iconUrl:null,id:`00000000-0000-4000-8000-000000001001`,name:`西松屋1`}},decorators:[e=>(0,c.jsx)(r,{children:(0,c.jsx)(e,{})})]},p={name:`入口卡`},m={name:`选择合并到的商家`,play:async({canvasElement:e})=>{await u.click(d(e).getByRole(`button`,{name:/合并到其他商家/})),await l(await d(e.ownerDocument.body).findByText(/写法相近/)).toBeInTheDocument()}},h={name:`确认合并`,play:async({canvasElement:e})=>{await u.click(d(e).getByRole(`button`,{name:/合并到其他商家/}));let t=d(e.ownerDocument.body);await u.click(await t.findByRole(`button`,{name:/^西松屋38 笔记录/})),await l(await t.findByText(`合并后的名称`)).toBeInTheDocument()}},g={name:`从预设选`,play:async({canvasElement:e})=>{await u.click(d(e).getByRole(`button`,{name:/合并到其他商家/}));let t=d(e.ownerDocument.body);await u.click(await t.findByRole(`tab`,{name:`从预设选`})),await l(await t.findByText(/购物订阅 · 日本 · 写法相近/)).toBeInTheDocument()}},_={name:`确认合并到预设商家`,play:async({canvasElement:e})=>{await u.click(d(e).getByRole(`button`,{name:/合并到其他商家/}));let t=d(e.ownerDocument.body);await u.click(await t.findByRole(`tab`,{name:`从预设选`})),await u.click(await t.findByRole(`button`,{name:/^西松屋/})),await l(await t.findByRole(`button`,{name:`添加并合并`})).toBeInTheDocument()}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "入口卡"
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "选择合并到的商家",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: /合并到其他商家/
    }));
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText(/写法相近/)).toBeInTheDocument();
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "确认合并",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: /合并到其他商家/
    }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("button", {
      name: /^西松屋38 笔记录/
    }));
    await expect(await body.findByText("合并后的名称")).toBeInTheDocument();
  }
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "从预设选",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: /合并到其他商家/
    }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("tab", {
      name: "从预设选"
    }));
    await expect(await body.findByText(/购物订阅 · 日本 · 写法相近/)).toBeInTheDocument();
  }
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "确认合并到预设商家",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: /合并到其他商家/
    }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("tab", {
      name: "从预设选"
    }));
    await userEvent.click(await body.findByRole("button", {
      name: /^西松屋/
    }));
    await expect(await body.findByRole("button", {
      name: "添加并合并"
    })).toBeInTheDocument();
  }
}`,..._.parameters?.docs?.source}}},v=[`Entry`,`Pick`,`Confirm`,`PickPreset`,`ConfirmPreset`]}))();export{h as Confirm,_ as ConfirmPreset,p as Entry,m as Pick,g as PickPreset,v as __namedExportsOrder,f as default};