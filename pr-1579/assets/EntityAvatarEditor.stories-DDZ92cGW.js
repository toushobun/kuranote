import{i as e}from"./preload-helper-D2yxXLVK.js";import{i as t,t as n}from"./accounts-DH4b54QW.js";import{n as r,t as i}from"./EntityAvatarEditor-DMCUSBXz.js";var a,o,s,c,l,u,d,f,p,m;e((()=>{t(),r(),a={title:`Molecules/UI/EntityAvatarEditor`,component:i,args:{iconUrl:``,kind:`merchant`,name:`LIFE超市`,onClear:()=>{},status:`idle`,toneKey:`merchant-1`}},o={name:`没有图标`},s={name:`获取中`,args:{status:`loading`}},c={name:`已获取图标`,args:{iconUrl:n.icon_url,status:`success`}},l={name:`获取失败`,args:{error:`网址无法访问，请确认后重试。`,status:`error`}},u={name:`账户`,args:{iconUrl:n.icon_url,kind:`account`,name:`三菱UFJ银行`,status:`success`,toneKey:`account-1`}},d={download:async()=>({error:`Storybook 中不下载图片`}),upload:async()=>({error:`Storybook 中不上传图片`})},f={name:`可更换头像（点头像打开抽屉）`,args:{imageActions:d,kind:`account`,name:`日元现金`,onSelect:()=>{},toneKey:`account-1`}},p={name:`预设图标`,args:{iconUrl:`kura:bank`,imageActions:d,kind:`account`,name:`三井住友银行`,onSelect:()=>{},toneKey:`account-1`}},o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  name: "没有图标"
}`,...o.parameters?.docs?.source}}},s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "获取中",
  args: {
    status: "loading"
  }
}`,...s.parameters?.docs?.source}}},c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "已获取图标",
  args: {
    iconUrl: accountWebsiteIconFixture.icon_url,
    status: "success"
  }
}`,...c.parameters?.docs?.source}}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  name: "获取失败",
  args: {
    error: "网址无法访问，请确认后重试。",
    status: "error"
  }
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "账户",
  args: {
    iconUrl: accountWebsiteIconFixture.icon_url,
    kind: "account",
    name: "三菱UFJ银行",
    status: "success",
    toneKey: "account-1"
  }
}`,...u.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "可更换头像（点头像打开抽屉）",
  args: {
    imageActions,
    kind: "account",
    name: "日元现金",
    onSelect: () => {},
    toneKey: "account-1"
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "预设图标",
  args: {
    iconUrl: "kura:bank",
    imageActions,
    kind: "account",
    name: "三井住友银行",
    onSelect: () => {},
    toneKey: "account-1"
  }
}`,...p.parameters?.docs?.source}}},m=[`Idle`,`Loading`,`Success`,`Error`,`Account`,`Changeable`,`Preset`]}))();export{u as Account,f as Changeable,l as Error,o as Idle,s as Loading,p as Preset,c as Success,m as __namedExportsOrder,a as default};