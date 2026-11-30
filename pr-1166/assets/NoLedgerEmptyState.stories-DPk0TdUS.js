import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{a as n,c as r,d as i,r as a,u as o}from"./LedgerSetupAbandonButton-DyjuLMng.js";import{n as s,t as c}from"./useLedgerSetupWizardLauncher-BWVbN_sj.js";import{n as l,t as u}from"./noLedgerMessages-CnBuF1Fz.js";import{n as d,t as f}from"./NoLedgerEmptyState-yRLr_jOu.js";function p({setupWizardActions:e,...t}){let n=s(e);return(0,m.jsx)(f,{...t,launcher:n})}var m,h,g,_,v,y;e((()=>{m=t(),u(),n(),c(),i(),d(),h=o({name:`家庭账本`,step:2}),g={title:`Organisms/Ledgers/NoLedgerEmptyState`,component:p,args:{description:l.pages.accounts.description,setupInProgress:null,setupWizardActions:a()},decorators:r},_={name:`创建账本`},v={name:`继续创建`,args:{setupInProgress:{id:h.setup.id,name:h.setup.name,step:h.setup.step},setupWizardActions:a(h)}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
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