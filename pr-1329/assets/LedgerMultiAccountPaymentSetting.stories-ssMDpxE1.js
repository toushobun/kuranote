import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./LedgerMultiAccountPaymentSetting-BpHV_1if.js";function o(){let[e,t]=(0,c.useState)(!1);return(0,s.jsx)(a,{enabled:e,onChange:t})}var s,c,l,u,d,f,p,m;t((()=>{s=r(),c=e(n()),i(),l={title:`Organisms/Ledgers/LedgerMultiAccountPaymentSetting`,component:a,args:{enabled:!0,onChange:()=>void 0}},u={name:`可交互启停`,render:()=>(0,s.jsx)(o,{})},d={name:`开启`},f={name:`关闭`,args:{enabled:!1}},p={name:`普通成员只读`,args:{canEdit:!1}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "可交互启停",
  render: () => <InteractivePreview />
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  name: "开启"
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "关闭",
  args: {
    enabled: false
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "普通成员只读",
  args: {
    canEdit: false
  }
}`,...p.parameters?.docs?.source}}},m=[`Interactive`,`Enabled`,`Disabled`,`MemberReadonly`]}))();export{f as Disabled,d as Enabled,u as Interactive,p as MemberReadonly,m as __namedExportsOrder,l as default};