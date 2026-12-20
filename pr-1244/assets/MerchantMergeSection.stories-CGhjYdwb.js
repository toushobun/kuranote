import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./ConfirmDialogProvider-BywaigAC.js";import{i,n as a}from"./merchants-BeQuA36_.js";import{n as o,t as s}from"./MerchantMergeSection-DPCG1KAy.js";var c,l,u,d,f,p,m,h,g;e((()=>{c=t(),i(),n(),o(),{expect:l,userEvent:u,within:d}=__STORYBOOK_MODULE_TEST__,f={title:`Organisms/Merchants/MerchantMergeSection`,component:s,args:{loadOptionsAction:async()=>({mergeOptions:a()}),mergeAction:()=>{},mergePending:!1,mergeState:{},source:{displayName:`西松屋1`,iconUrl:null,id:`00000000-0000-4000-8000-000000001001`,name:`西松屋1`}},decorators:[e=>(0,c.jsx)(r,{children:(0,c.jsx)(e,{})})]},p={name:`入口卡`},m={name:`选择合并到的商家`,play:async({canvasElement:e})=>{await u.click(d(e).getByRole(`button`,{name:/合并到其他商家/})),await l(await d(e.ownerDocument.body).findByText(/写法相近/)).toBeInTheDocument()}},h={name:`确认合并`,play:async({canvasElement:e})=>{await u.click(d(e).getByRole(`button`,{name:/合并到其他商家/}));let t=d(e.ownerDocument.body);await u.click(await t.findByRole(`button`,{name:/^西松屋38 笔记录/})),await l(await t.findByText(`合并后的名称`)).toBeInTheDocument()}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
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
}`,...h.parameters?.docs?.source}}},g=[`Entry`,`Pick`,`Confirm`]}))();export{h as Confirm,p as Entry,m as Pick,g as __namedExportsOrder,f as default};