import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./LedgerSpecialStatusSetting-DUJQr_Dt.js";function o(){let[e,t]=(0,c.useState)(!0);return(0,s.jsx)(a,{enabled:e,onChange:t})}var s,c,l,u,d,f,p,m,h;t((()=>{s=r(),c=e(n()),i(),l={title:`Organisms/Ledgers/LedgerSpecialStatusSetting`,component:a,args:{enabled:!0,onChange:()=>void 0}},u={name:`可交互启停`,render:()=>(0,s.jsx)(o,{})},d={name:`关闭`,args:{enabled:!1}},f={name:`普通成员只读`,args:{canEdit:!1}},p={name:`加载状态`,args:{state:`loading`}},m={name:`错误状态`,args:{onRetry:()=>void 0,state:`error`}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "可交互启停",
  render: () => <InteractivePreview />
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  name: "关闭",
  args: {
    enabled: false
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "普通成员只读",
  args: {
    canEdit: false
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "加载状态",
  args: {
    state: "loading"
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "错误状态",
  args: {
    onRetry: () => undefined,
    state: "error"
  }
}`,...m.parameters?.docs?.source}}},h=[`Interactive`,`Disabled`,`MemberReadonly`,`Loading`,`Error`]}))();export{d as Disabled,m as Error,u as Interactive,p as Loading,f as MemberReadonly,h as __namedExportsOrder,l as default};