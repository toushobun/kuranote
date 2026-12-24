import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Typography-TqkYC-e7.js";import{n as i,t as a}from"./Box-B1nbfIRq.js";import{n as o,t as s}from"./styles-FAPe9WCt.js";import{n as c,t as l}from"./userThemeTokens-DIeDsZsX.js";import{i as u,r as d}from"./userThemeCssVariables-C_-sU0Ut.js";import{n as f,t as p}from"./Stack-dP4jPzy-.js";import{n as m,r as h}from"./DynamicMuiThemeProvider-Cl1KQJ4w.js";import{n as g,t as _}from"./PrimaryActionButton-B_cEWLxy.js";import{n as v,t as y}from"./primaryActionButtonSx-CWYDEC3Y.js";function b(){return(0,x.jsx)(f,{spacing:1.5,children:S.map(e=>{let t=c[e];return(0,x.jsx)(o,{theme:m(e),children:(0,x.jsx)(i,{style:d(e),sx:{bgcolor:`background.default`,border:1,borderColor:`divider`,borderRadius:2,p:2},children:(0,x.jsxs)(f,{spacing:1,children:[(0,x.jsx)(n,{sx:{fontWeight:700},children:t.name}),(0,x.jsxs)(f,{direction:`row`,spacing:1,children:[(0,x.jsx)(_,{children:`保存修改`}),(0,x.jsx)(_,{disabled:!0,children:`禁用状态`})]})]})})},e)})})}var x,S,C,w,T,E,D,O;e((()=>{x=t(),a(),p(),s(),r(),h(),u(),l(),g(),y(),S=[`amberWarmth`,`emeraldMorning`,`deepSeaStarlight`],C={title:`Atoms/UI/PrimaryActionButton`,component:_},w={name:`默认`,args:{children:`保存修改`}},T={name:`禁用状态`,args:{children:`保存修改`,disabled:!0}},E={name:`多主题文字对比`,render:()=>(0,x.jsx)(b,{})},D={name:`悬停不提亮`,args:{children:`保存修改`,sx:v}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  name: "默认",
  args: {
    children: "保存修改"
  }
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  name: "禁用状态",
  args: {
    children: "保存修改",
    disabled: true
  }
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  name: "多主题文字对比",
  render: () => <PrimaryActionButtonThemePreview />
}`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "悬停不提亮",
  args: {
    children: "保存修改",
    sx: primaryActionButtonNoHoverBrightenSx
  }
}`,...D.parameters?.docs?.source}}},O=[`Default`,`Disabled`,`MultipleThemes`,`NoHoverBrighten`]}))();export{w as Default,T as Disabled,E as MultipleThemes,D as NoHoverBrighten,O as __namedExportsOrder,C as default};