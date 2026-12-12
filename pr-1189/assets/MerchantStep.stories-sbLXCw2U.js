import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{i as n,r}from"./transactionStepFlow-BNIJ5Kqf.js";import{n as i,t as a}from"./MerchantStep-DIYvrwja.js";var o,s,c,l,u,d,f,p,m,h,g,_;e((()=>{o=t(),r(),i(),{userEvent:s,within:c}=__STORYBOOK_MODULE_TEST__,l={title:`Organisms/Transactions/MerchantStep`,component:a,args:n,decorators:[e=>(0,o.jsx)(`div`,{style:{height:520},children:(0,o.jsx)(e,{})})]},u={name:`商家默认（常用不足八个）`},d={name:`没有商家`,args:{merchants:[],frequentMerchants:[]}},f={name:`商家分类联动`,play:async({canvasElement:e})=>{await s.click(c(e.ownerDocument.body).getByRole(`button`,{name:`餐饮`}))}},p={name:`商家搜索`,play:async({canvasElement:e})=>{await s.type(c(e.ownerDocument.body).getByRole(`textbox`,{name:`搜索商家`}),`LIFE`)}},m={name:`商家搜索命中别名`,play:async({canvasElement:e})=>{await s.type(c(e.ownerDocument.body).getByRole(`textbox`,{name:`搜索商家`}),`ライフ`)}},h={name:`搜索不到商家`,play:async({canvasElement:e})=>{await s.type(c(e.ownerDocument.body).getByRole(`textbox`,{name:`搜索商家`}),`星野咖啡`)}},g={name:`无管理权限（隐藏新增入口）`,args:{onAddMerchant:void 0}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "商家默认（常用不足八个）"
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  name: "没有商家",
  args: {
    merchants: [],
    frequentMerchants: []
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "商家分类联动",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement.ownerDocument.body).getByRole("button", {
      name: "餐饮"
    }));
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "商家搜索",
  play: async ({
    canvasElement
  }) => {
    await userEvent.type(within(canvasElement.ownerDocument.body).getByRole("textbox", {
      name: "搜索商家"
    }), "LIFE");
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "商家搜索命中别名",
  play: async ({
    canvasElement
  }) => {
    await userEvent.type(within(canvasElement.ownerDocument.body).getByRole("textbox", {
      name: "搜索商家"
    }), "ライフ");
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "搜索不到商家",
  play: async ({
    canvasElement
  }) => {
    await userEvent.type(within(canvasElement.ownerDocument.body).getByRole("textbox", {
      name: "搜索商家"
    }), "星野咖啡");
  }
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "无管理权限（隐藏新增入口）",
  args: {
    onAddMerchant: undefined
  }
}`,...g.parameters?.docs?.source}}},_=[`MerchantDefault`,`EmptyMerchants`,`FilteredMerchants`,`MerchantSearch`,`MerchantAliasSearch`,`NoSearchResults`,`WithoutCreatePermission`]}))();export{d as EmptyMerchants,f as FilteredMerchants,m as MerchantAliasSearch,u as MerchantDefault,p as MerchantSearch,h as NoSearchResults,g as WithoutCreatePermission,_ as __namedExportsOrder,l as default};