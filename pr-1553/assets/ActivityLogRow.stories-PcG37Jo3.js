import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,t as n}from"./translate-BUZjgf1H.js";import{i as r,u as i}from"./activityLogFixtures-BDlj73Js.js";import{n as a,t as o}from"./ActivityLogRow-DAt86UkQ.js";var s,c,l,u,d,f;e((()=>{n(),i(),a(),{fn:s}=__STORYBOOK_MODULE_TEST__,c={title:`Organisms/Settings/ActivityLogRow`,component:o,args:{actor:r[`user-a`],actorUserId:`user-a`,canUndo:!0,onOpen:s(),onUndo:s(),targetText:`全家 · ¥1,280 → ¥1,580`,time:`11:40`,undone:!1,verb:t(`activityLog.verbs.update`)}},l={name:`可撤回`},u={name:`已撤回`,args:{undone:!0}},d={name:`不能撤回`,args:{canUndo:!1}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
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
}`,...d.parameters?.docs?.source}}},f=[`Default`,`Undone`,`ReadOnly`]}))();export{l as Default,d as ReadOnly,u as Undone,f as __namedExportsOrder,c as default};