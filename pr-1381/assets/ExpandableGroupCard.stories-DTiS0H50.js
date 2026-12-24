import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Box-B1nbfIRq.js";import{n as o,t as s}from"./theme-BF045OK0.js";import{n as c,t as l}from"./Stack-dP4jPzy-.js";import{i as u,n as d,t as f}from"./DataItemCard-DPXGUP_h.js";import{n as p,t as m}from"./Skeleton-G7mvnKaW.js";import{n as h,t as g}from"./KeyboardArrowRightRounded-5JIwOiFX.js";import{n as _,r as v,t as y}from"./ExpandableGroupCard-CvrUJrnu.js";import{n as b,t as x}from"./DataItemCardList-CUK4Ip0N.js";function S({count:e}){return(0,C.jsx)(x,{children:Array.from({length:e},(e,t)=>(0,C.jsx)(f,{disablePadding:!0,sx:{px:d},children:(0,C.jsxs)(c,{direction:`row`,spacing:{xs:.5,sm:1},sx:{alignItems:`center`,minHeight:60,py:.75},children:[(0,C.jsx)(g,{"aria-hidden":`true`,sx:{color:`text.disabled`,mx:.5}}),(0,C.jsx)(p,{height:38,sx:{borderRadius:`${s.radius.sm}px`},variant:`rounded`,width:38}),(0,C.jsxs)(c,{spacing:.5,sx:{flex:1,pl:{xs:.75,sm:.25}},children:[(0,C.jsx)(p,{width:`36%`}),(0,C.jsx)(p,{width:`24%`})]}),(0,C.jsx)(p,{height:28,variant:`circular`,width:28}),(0,C.jsx)(p,{height:28,variant:`circular`,width:28})]})},t))})}var C,w=t((()=>{C=r(),h(),m(),l(),u(),b(),o(),S.__docgenInfo={description:`收起状态的分组卡片骨架（箭头、图标、名称与小字、编辑与拖动）。
商家管理、分类管理的加载画面共用，与 ExpandableGroupCard 的标题行同尺寸。`,methods:[],displayName:`ExpandableGroupCardListSkeleton`,props:{count:{required:!0,tsType:{name:`number`},description:``}}}})),T,E,D,O,k,A,j,M;t((()=>{T=r(),a(),E=e(n()),v(),w(),D={title:`Molecules/UI/ExpandableGroupCard`,component:y,decorators:[e=>(0,T.jsx)(i,{sx:{maxWidth:420,p:2},children:(0,T.jsx)(e,{})})],args:{children:(0,T.jsx)(_,{children:`还没有小分类`}),expanded:!0,icon:`dining`,name:`餐饮`,onToggle:()=>{}},render:function(e){let[t,n]=(0,E.useState)(e.expanded);return(0,T.jsx)(y,{...e,expanded:t,onToggle:()=>n(e=>!e)})}},O={name:`展开`},k={name:`收起`,args:{expanded:!1}},A={name:`拖到收起的分组上`,args:{dropTarget:!0,expanded:!1}},j={name:`加载骨架`,render:()=>(0,T.jsx)(S,{count:3})},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: "展开"
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "收起",
  args: {
    expanded: false
  }
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: "拖到收起的分组上",
  args: {
    dropTarget: true,
    expanded: false
  }
}`,...A.parameters?.docs?.source}}},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  name: "加载骨架",
  render: () => <ExpandableGroupCardListSkeleton count={3} />
}`,...j.parameters?.docs?.source}}},M=[`Expanded`,`Collapsed`,`DropTarget`,`Skeleton`]}))();export{k as Collapsed,A as DropTarget,O as Expanded,j as Skeleton,M as __namedExportsOrder,D as default};