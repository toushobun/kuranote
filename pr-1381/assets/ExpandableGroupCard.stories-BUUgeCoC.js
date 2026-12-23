import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Box-B1nbfIRq.js";import{n as o,r as s,t as c}from"./ExpandableGroupCard-BC25cSBV.js";var l,u,d,f,p,m,h;t((()=>{l=r(),a(),u=e(n()),s(),d={title:`Molecules/UI/ExpandableGroupCard`,component:c,decorators:[e=>(0,l.jsx)(i,{sx:{maxWidth:420,p:2},children:(0,l.jsx)(e,{})})],args:{children:(0,l.jsx)(o,{children:`还没有小分类`}),expanded:!0,icon:`dining`,name:`餐饮`,onToggle:()=>{}},render:function(e){let[t,n]=(0,u.useState)(e.expanded);return(0,l.jsx)(c,{...e,expanded:t,onToggle:()=>n(e=>!e)})}},f={name:`展开`},p={name:`收起`,args:{expanded:!1}},m={name:`拖到收起的分组上`,args:{dropTarget:!0,expanded:!1}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "展开"
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "收起",
  args: {
    expanded: false
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "拖到收起的分组上",
  args: {
    dropTarget: true,
    expanded: false
  }
}`,...m.parameters?.docs?.source}}},h=[`Expanded`,`Collapsed`,`DropTarget`]}))();export{p as Collapsed,m as DropTarget,f as Expanded,h as __namedExportsOrder,d as default};