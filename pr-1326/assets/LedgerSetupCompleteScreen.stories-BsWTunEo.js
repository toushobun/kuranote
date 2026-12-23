import{i as e}from"./preload-helper-D2yxXLVK.js";import{a as t,c as n,d as r,i,l as a,s as o}from"./LedgerSetupAbandonButton-CySiTsqA.js";import{n as s,t as c}from"./LedgerSetupWizard-DOYGbT2l.js";async function l(e){let t=d(e.ownerDocument.body);await u.click(await t.findByRole(`button`,{name:`完成创建`})),await t.findByRole(`button`,{name:/^邀请成员/}),await u.click(t.getByRole(`button`,{name:`完成`})),await t.findByRole(`heading`,{name:`一切就绪！`})}var u,d,f,p,m,h,g,_;e((()=>{s(),t(),r(),{userEvent:u,within:d}=__STORYBOOK_MODULE_TEST__,f=a(),p=a({accounts:{items:[],skipped:!0}}),m={title:`Organisms/Ledgers/LedgerSetupCompleteScreen`,component:c,decorators:n,args:{actions:i(f,{inviteMembers:{pendingInvites:[],placeholderMembers:[{displayName:`奶奶`,id:`placeholder-1`}]}}),...o,progress:f},parameters:{viewport:{defaultViewport:`mobile2`}},play:async({canvasElement:e})=>l(e)},h={name:`全部有数字（跳转首页）`,args:{completeHref:`/dashboard`}},g={name:`部分为 0（留在原页）`,args:{actions:i(p),progress:p}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "全部有数字（跳转首页）",
  args: {
    completeHref: "/dashboard"
  }
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "部分为 0（留在原页）",
  args: {
    actions: createLedgerSetupWizardStoryActions(partlyEmptyProgress),
    progress: partlyEmptyProgress
  }
}`,...g.parameters?.docs?.source}}},_=[`AllStats`,`PartlyZero`]}))();export{h as AllStats,g as PartlyZero,_ as __namedExportsOrder,m as default};