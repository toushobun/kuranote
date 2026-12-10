import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{a as n,c as r,d as i,r as a,u as o}from"./LedgerSetupAbandonButton-8BgtnvZq.js";import{i as s,n as c,r as l,t as u}from"./useLedgerSetupWizardLauncher-CYviIprw.js";import{n as d,t as f}from"./noLedgerMessages-B_5G1ybZ.js";import{n as p,t as m}from"./NoLedgerEmptyState-Jm6Xm8P2.js";function h({setupWizardActions:e,...t}){let n=c(e);return(0,g.jsxs)(g.Fragment,{children:[(0,g.jsx)(m,{...t,launcher:n}),(0,g.jsx)(l,{launcher:n})]})}var g,_,v,y,b,x;e((()=>{g=t(),f(),n(),s(),u(),i(),p(),_=o({name:`家庭账本`,step:2}),v={title:`Organisms/Ledgers/NoLedgerEmptyState`,component:h,args:{description:d.pages.accounts.description,setupInProgress:null,setupWizardActions:a()},decorators:r},y={name:`创建账本`},b={name:`继续创建`,args:{setupInProgress:{id:_.setup.id,name:_.setup.name,step:_.setup.step},setupWizardActions:a(_)}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "创建账本"
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  name: "继续创建",
  args: {
    setupInProgress: {
      id: progress.setup.id,
      name: progress.setup.name,
      step: progress.setup.step
    },
    setupWizardActions: createLedgerSetupWizardLauncherStoryActions(progress)
  }
}`,...b.parameters?.docs?.source}}},x=[`Create`,`Resume`]}))();export{y as Create,b as Resume,x as __namedExportsOrder,v as default};