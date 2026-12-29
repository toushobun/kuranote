import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,r as n}from"./MerchantCreate-Dh10ZqmX.js";var r,i,a,o;e((()=>{n(),r={title:`Templates/Merchants/MerchantCreateTemplate`,component:t,args:{createMerchantAction:async()=>({}),fetchIconAction:async()=>({iconUrl:`https://t2.gstatic.com/faviconV2?url=https://example.com`,success:`网站图标已获取，保存后会缓存`}),ledgerId:`ledger-1`,matchPresetAction:async e=>[`罗森`,`lawson`,`ローソン`].includes(e.toLowerCase())?{aliases:[`罗森`,`LAWSON`],iconUrl:null,key:`lawson`,name:`ローソン`,tagNames:[`便利店`],websiteUrl:`https://www.lawson.co.jp/`}:null,tags:[{icon:`convenience-store`,id:`tag-cvs`,merchant_count:0,name:`便利店`,sort_order:0}]}},i={name:`新增商家页面`},a={name:`名称对上预设商家（#1505）`,args:{initialName:`罗森`}},i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "新增商家页面"
}`,...i.parameters?.docs?.source}}},a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  name: "名称对上预设商家（#1505）",
  args: {
    initialName: "罗森"
  }
}`,...a.parameters?.docs?.source}}},o=[`Default`,`PresetMatch`]}))();export{i as Default,a as PresetMatch,o as __namedExportsOrder,r as default};