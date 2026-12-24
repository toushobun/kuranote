import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Typography-TqkYC-e7.js";import{n as i,t as a}from"./Box-B1nbfIRq.js";import{n as o,t as s}from"./SwipeActionRow-CnZ28mOX.js";function c({title:e,amount:t}){return(0,l.jsxs)(i,{sx:{alignItems:`center`,display:`flex`,gap:1.5,py:1.5},children:[(0,l.jsx)(n,{sx:{flex:1,fontWeight:700},children:e}),(0,l.jsx)(n,{sx:{fontWeight:700},children:t})]})}var l,u,d,f,p,m;e((()=>{l=t(),a(),r(),o(),{fn:u}=__STORYBOOK_MODULE_TEST__,d={title:`Molecules/UI/SwipeActionRow`,component:s,args:{actions:[{key:`delete`,label:`删除`,onClick:u(),tone:`delete`}],children:(0,l.jsx)(c,{amount:`-¥486`,title:`7-Eleven`})},decorators:[e=>(0,l.jsx)(i,{sx:{bgcolor:`background.paper`,px:2},children:(0,l.jsx)(e,{})})]},f={name:`只有删除`},p={name:`两个按钮`,args:{actions:[{key:`copy`,label:`复制`,onClick:u(),tone:`neutral`},{key:`delete`,label:`删除`,onClick:u(),tone:`delete`}]}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "只有删除"
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "两个按钮",
  args: {
    actions: [{
      key: "copy",
      label: "复制",
      onClick: fn(),
      tone: "neutral"
    }, {
      key: "delete",
      label: "删除",
      onClick: fn(),
      tone: "delete"
    }]
  }
}`,...p.parameters?.docs?.source}}},m=[`DeleteOnly`,`TwoActions`]}))();export{f as DeleteOnly,p as TwoActions,m as __namedExportsOrder,d as default};