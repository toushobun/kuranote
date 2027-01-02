import{i as e}from"./preload-helper-D2yxXLVK.js";import{i as t,r as n}from"./translate-Clvfcebp.js";import{d as r,t as i}from"./activityLogFixtures-D9EPWa17.js";import{n as a,t as o}from"./ActivityLogRow-B-2QvsM4.js";var s,c,l,u,d,f,p;e((()=>{n(),r(),a(),{fn:s}=__STORYBOOK_MODULE_TEST__,c={title:`Organisms/Settings/ActivityLogRow`,component:o,args:{actor:i(),actorUserId:`user-a`,canUndo:!0,onOpen:s(),onUndo:s(),targetText:`全家 · ¥1,280 → ¥1,580`,time:`11:40`,undone:!1,verb:t(`activityLog.verbs.update`)}},l={name:`可撤回`},u={name:`已撤回`,args:{undone:!0}},d={name:`不能撤回`,args:{canUndo:!1}},f={name:`AI 代为操作`,args:{actor:i(!0)}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  name: "可撤回"
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "已撤回",
  args: {
    undone: true
  }
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  name: "不能撤回",
  args: {
    canUndo: false
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "AI 代为操作",
  args: {
    actor: activityActor(true)
  }
}`,...f.parameters?.docs?.source}}},p=[`Default`,`Undone`,`ReadOnly`,`ViaAi`]}))();export{l as Default,d as ReadOnly,u as Undone,f as ViaAi,p as __namedExportsOrder,c as default};