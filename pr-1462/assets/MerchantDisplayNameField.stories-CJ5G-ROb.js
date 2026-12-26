import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./ConfirmDialogProvider-Dn4-lmXd.js";import{a as i,t as a}from"./merchants-CL__mPDT.js";import{i as o,n as s,r as c,t as l}from"./useMerchantAliasDraft-T30c-XER.js";function u({initialAliases:e}){return(0,d.jsx)(c,{draft:s(e),merchantName:`LIFE超市`})}var d,f,p,m,h,g,_,v;e((()=>{d=t(),i(),n(),o(),l(),{expect:f,userEvent:p,within:m}=__STORYBOOK_MODULE_TEST__,h={title:`Organisms/Merchants/MerchantDisplayNameField`,component:u,args:{initialAliases:[]},decorators:[e=>(0,d.jsx)(r,{children:(0,d.jsx)(e,{})})]},g={name:`新增商家·添加别名`,play:async({canvasElement:e})=>{let t=m(e),n=m(e.ownerDocument.body);await p.click(t.getByRole(`button`,{name:`管理显示名与别名`})),await p.type(await n.findByRole(`textbox`,{name:`输入新的别名`}),`来福`),await p.click(n.getByRole(`button`,{name:`添加`})),await p.click(n.getByRole(`button`,{name:`将来福设为展示名`})),await p.click(n.getByRole(`button`,{name:`确定`})),await f(await t.findByDisplayValue(`来福`)).toBeInTheDocument()}},_={name:`编辑商家·已有别名`,args:{initialAliases:[a({is_preferred:!0})]}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "新增商家·添加别名",
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", {
      name: "管理显示名与别名"
    }));
    await userEvent.type(await page.findByRole("textbox", {
      name: "输入新的别名"
    }), "来福");
    await userEvent.click(page.getByRole("button", {
      name: "添加"
    }));
    await userEvent.click(page.getByRole("button", {
      name: "将来福设为展示名"
    }));
    await userEvent.click(page.getByRole("button", {
      name: "确定"
    }));
    await expect(await canvas.findByDisplayValue("来福")).toBeInTheDocument();
  }
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "编辑商家·已有别名",
  args: {
    initialAliases: [createMerchantAliasRow({
      is_preferred: true
    })]
  }
}`,..._.parameters?.docs?.source}}},v=[`NewMerchant`,`ExistingAliases`]}))();export{_ as ExistingAliases,g as NewMerchant,v as __namedExportsOrder,h as default};