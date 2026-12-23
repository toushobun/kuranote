import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{a as n,c as r,d as i,r as a,u as o}from"./LedgerSetupAbandonButton-BbS-lOO_.js";import{i as s,n as c,r as l,t as u}from"./useLedgerSetupWizardLauncher-BFY1hMVP.js";import{n as d,t as f}from"./NoLedgerEmptyState-CVnLtRFA.js";function p({setupWizardActions:e,...t}){let n=c(e);return(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(f,{...t,launcher:n}),(0,m.jsx)(l,{launcher:n})]})}var m,h,g,_,v,y;e((()=>{m=t(),n(),s(),u(),i(),d(),h=o({name:`家庭账本`,step:2}),g={title:`Organisms/Ledgers/NoLedgerEmptyState`,component:p,args:{setupInProgress:null,setupWizardActions:a()},decorators:r},_={name:`创建账本`},v={name:`继续创建`,args:{setupInProgress:{id:h.setup.id,name:h.setup.name,step:h.setup.step},setupWizardActions:a(h)}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "创建账本"
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "继续创建",
  args: {
    setupInProgress: {
      id: progress.setup.id,
      name: progress.setup.name,
      step: progress.setup.step
    },
    setupWizardActions: createLedgerSetupWizardLauncherStoryActions(progress)
  }
}`,...v.parameters?.docs?.source}}},y=[`Create`,`Resume`]}))();export{_ as Create,v as Resume,y as __namedExportsOrder,g as default};