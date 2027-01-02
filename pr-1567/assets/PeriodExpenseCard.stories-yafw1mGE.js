import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./translate-DNzsBNMq.js";import{n as i,t as a}from"./Typography-B-bBDio_.js";import{n as o,t as s}from"./theme-DrcbLtFT.js";import{s as c,y as l}from"./transactions-CMXkJPDg.js";import{n as u,t as d}from"./SectionCard-BkaOOrsb.js";function f({expense:e,label:t,recordCount:r}){return(0,p.jsxs)(d,{sx:{borderRadius:`${s.radius.md}px`,flex:1,p:1.8},children:[(0,p.jsx)(i,{sx:{color:`text.secondary`,fontSize:12,mb:.6},children:t}),(0,p.jsxs)(i,{sx:{color:`var(--user-theme-negative-amount)`,fontSize:20,fontWeight:900,lineHeight:1.2},children:[`-`,c(e)]}),r>0?(0,p.jsx)(i,{sx:{color:`text.secondary`,fontSize:11,mt:.4},children:n(`dashboardUi.PeriodExpenseCard.recordCount`,{recordCount:String(r)})}):null]})}var p,m=e((()=>{p=t(),a(),u(),o(),l(),r(),f.__docgenInfo={description:``,methods:[],displayName:`PeriodExpenseCard`,props:{expense:{required:!0,tsType:{name:`string`},description:``},label:{required:!0,tsType:{name:`string`},description:``},recordCount:{required:!0,tsType:{name:`number`},description:``}}}})),h,g,_,v,y;e((()=>{m(),h={title:`Molecules/Dashboard/PeriodExpenseCard`,component:f,args:{label:`今日支出`,expense:`3200`,recordCount:5}},g={name:`周期支出卡片`},_={name:`本周支出`,args:{label:`本周支出`,expense:`18500`,recordCount:12}},v={name:`无支出`,args:{label:`今日支出`,expense:`0`,recordCount:0}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "周期支出卡片"
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "本周支出",
  args: {
    label: "本周支出",
    expense: "18500",
    recordCount: 12
  }
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "无支出",
  args: {
    label: "今日支出",
    expense: "0",
    recordCount: 0
  }
}`,...v.parameters?.docs?.source}}},y=[`Default`,`Weekly`,`Zero`]}))();export{g as Default,_ as Weekly,v as Zero,y as __namedExportsOrder,h as default};