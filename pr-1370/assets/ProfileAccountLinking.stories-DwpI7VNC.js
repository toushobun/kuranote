import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./ConfirmDialogProvider-C7bX5VDI.js";import{r as i,s as a}from"./SettingsEntryList-DC8VYKH7.js";import{a as o,b as s,c,i as l,l as u,s as d,u as f,v as p,y as m}from"./userProfileFixtures-BKoEjw3X.js";import{n as h,t as g}from"./ProfileAccountLinking-ALSw9ktN.js";var _,v,y,b,x,S,C,w,T,E;e((()=>{_=t(),n(),a(),u(),h(),v={title:`Organisms/Settings/ProfileAccountLinking`,component:g,decorators:[e=>(0,_.jsx)(r,{children:(0,_.jsx)(i,{label:`账号安全`,children:(0,_.jsx)(e,{})})})],args:{googleIdentity:s,isLast:!0,linkAction:f,linkFeedback:null,unlinkAction:p}},y={name:`未绑定（点击绑定后等待跳转）`},b={name:`未绑定（无法连接 Google）`,args:{linkAction:l}},x={name:`已绑定（可解除绑定）`,args:{googleIdentity:m}},S={name:`已绑定（解除绑定失败）`,args:{googleIdentity:m,unlinkAction:o}},C={name:`已绑定（Google 是唯一登录身份，禁止解除）`,args:{googleIdentity:c}},w={name:`Google 授权回跳：绑定成功`,args:{googleIdentity:m,linkFeedback:{kind:`success`}}},T={name:`Google 授权回跳：该 Google 账号已被其他用户使用`,args:{linkFeedback:{kind:`failure`,message:d}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "未绑定（点击绑定后等待跳转）"
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  name: "未绑定（无法连接 Google）",
  args: {
    linkAction: failedLinkGoogleIdentityAction
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  name: "已绑定（可解除绑定）",
  args: {
    googleIdentity: unlinkableGoogleIdentity
  }
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  name: "已绑定（解除绑定失败）",
  args: {
    googleIdentity: unlinkableGoogleIdentity,
    unlinkAction: failedUnlinkGoogleIdentityAction
  }
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  name: "已绑定（Google 是唯一登录身份，禁止解除）",
  args: {
    googleIdentity: googleOnlyIdentity
  }
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  name: "Google 授权回跳：绑定成功",
  args: {
    googleIdentity: unlinkableGoogleIdentity,
    linkFeedback: {
      kind: "success"
    }
  }
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  name: "Google 授权回跳：该 Google 账号已被其他用户使用",
  args: {
    linkFeedback: {
      kind: "failure",
      message: googleIdentityAlreadyExistsMessage
    }
  }
}`,...T.parameters?.docs?.source}}},E=[`Unlinked`,`LinkStartFailed`,`Linked`,`UnlinkFailed`,`GoogleOnly`,`LinkedFromCallback`,`IdentityAlreadyExists`]}))();export{C as GoogleOnly,T as IdentityAlreadyExists,b as LinkStartFailed,x as Linked,w as LinkedFromCallback,S as UnlinkFailed,y as Unlinked,E as __namedExportsOrder,v as default};