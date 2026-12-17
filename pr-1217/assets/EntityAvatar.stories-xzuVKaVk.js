import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Stack-Db2VWOVU.js";import{i,t as a}from"./accounts-DH4b54QW.js";import{n as o,t as s}from"./EntityAvatar-BAcP_Dzs.js";var c,l,u,d,f,p,m,h,g;e((()=>{c=t(),r(),i(),o(),l={title:`Atoms/UI/EntityAvatar`,component:s,args:{kind:`merchant`,name:`LIFE超市`,size:48,toneKey:`merchant-1`}},u={name:`商家（名称文字）`},d={name:`商家（图标铺满）`,args:{iconUrl:a.icon_url}},f={name:`账户（名称文字）`,args:{kind:`account`,name:`日元现金`,toneKey:`account-1`}},p={name:`账户（图标铺满）`,args:{kind:`account`,name:`三菱UFJ银行`,iconUrl:a.icon_url,toneKey:`account-1`}},m={name:`获取中`,args:{loading:!0,loadingLabel:`正在获取网站图标…`,size:72}},h={name:`各处尺寸`,render:e=>(0,c.jsx)(n,{direction:`row`,spacing:2,sx:{alignItems:`center`},children:[24,34,40,48,72].map(t=>(0,c.jsx)(s,{...e,size:t},t))})},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "商家（名称文字）"
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  name: "商家（图标铺满）",
  args: {
    iconUrl: accountWebsiteIconFixture.icon_url
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "账户（名称文字）",
  args: {
    kind: "account",
    name: "日元现金",
    toneKey: "account-1"
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "账户（图标铺满）",
  args: {
    kind: "account",
    name: "三菱UFJ银行",
    iconUrl: accountWebsiteIconFixture.icon_url,
    toneKey: "account-1"
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "获取中",
  args: {
    loading: true,
    loadingLabel: "正在获取网站图标…",
    size: 72
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "各处尺寸",
  render: args => <Stack direction="row" spacing={2} sx={{
    alignItems: "center"
  }}>
      {[24, 34, 40, 48, 72].map(size => <EntityAvatar key={size} {...args} size={size} />)}
    </Stack>
}`,...h.parameters?.docs?.source}}},g=[`MerchantText`,`MerchantIcon`,`AccountText`,`AccountIcon`,`Loading`,`Sizes`]}))();export{p as AccountIcon,f as AccountText,m as Loading,d as MerchantIcon,u as MerchantText,h as Sizes,g as __namedExportsOrder,l as default};