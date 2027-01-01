import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,r as n}from"./MerchantCreate-CDdEN12_.js";var r,i,a,o,s,c,l;e((()=>{n(),r={title:`Templates/Merchants/MerchantCreateTemplate`,component:t,args:{createMerchantAction:async()=>({}),fetchIconAction:async()=>({iconUrl:`https://t2.gstatic.com/faviconV2?url=https://example.com`,success:`网站图标已获取，保存后会缓存`}),ledgerId:`ledger-1`,matchPresetAction:async e=>({exists:[`711`,`seven-eleven`].includes(e.toLowerCase()),preset:[`罗森`,`lawson`,`ローソン`].includes(e.toLowerCase())?{aliases:[`罗森`,`LAWSON`],iconUrl:null,key:`lawson`,name:`ローソン`,tagNames:[`便利店`],websiteUrl:`https://www.lawson.co.jp/`}:null}),tags:[{icon:`convenience-store`,id:`tag-cvs`,merchant_count:0,name:`便利店`,sort_order:0}]}},i={name:`新增商家页面`},a={name:`名称对上预设商家（#1505）`,args:{initialName:`罗森`}},o={name:`账本里已有同名商家（#1505）`,args:{initialName:`711`}},s={name:`名称可以新增（#1505）`,args:{initialName:`街角的小店`}},c={name:`名称检查中（#1505）`,args:{initialName:`ドン`,matchPresetAction:()=>new Promise(()=>{})}},i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "新增商家页面"
}`,...i.parameters?.docs?.source}}},a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  name: "名称对上预设商家（#1505）",
  args: {
    initialName: "罗森"
  }
}`,...a.parameters?.docs?.source}}},o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  name: "账本里已有同名商家（#1505）",
  args: {
    initialName: "711"
  }
}`,...o.parameters?.docs?.source}}},s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "名称可以新增（#1505）",
  args: {
    initialName: "街角的小店"
  }
}`,...s.parameters?.docs?.source}}},c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "名称检查中（#1505）",
  args: {
    initialName: "ドン",
    matchPresetAction: () => new Promise<never>(() => {})
  }
}`,...c.parameters?.docs?.source}}},l=[`Default`,`PresetMatch`,`NameExists`,`NameAvailable`,`NameChecking`]}))();export{i as Default,s as NameAvailable,c as NameChecking,o as NameExists,a as PresetMatch,l as __namedExportsOrder,r as default};