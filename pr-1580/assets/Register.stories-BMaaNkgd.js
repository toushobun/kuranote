import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{i as n,r}from"./translate-3f_TPFke.js";import{n as i,t as a}from"./Paper-DXmb4iX3.js";import{n as o,t as s}from"./Typography-B-bBDio_.js";import{n as c,t as l}from"./Box-CkNDFXJd.js";import{S as u,l as d}from"./paths-BEG1Vc8a.js";import{n as f,t as p}from"./AuthLocaleSwitch-B7gctWgI.js";import{n as m,t as h}from"./GoogleAuthSection-h4LBh10m.js";import{o as g,t as _}from"./auth-MeHU63Qm.js";import{a as v,i as y}from"./appName-DHKcmPIF.js";import{a as b,i as x,n as S,o as C,r as w,t as T}from"./turnstileTestDouble-3OCCljRt.js";import{n as E,t as D}from"./Link-B4RWcxzh.js";import{n as O,t as k}from"./Container-BBDdiR6s.js";function A({checkEmailAvailabilityAction:e,googleAction:t,googleErrorMessage:r,initialRequestOtpState:a,loginHref:s=u.login,requestOtpAction:l,submitOtpAction:d,turnstileSiteKey:f}){return(0,j.jsx)(c,{component:`main`,sx:{alignItems:`center`,display:`flex`,minHeight:`100vh`,py:8},children:(0,j.jsxs)(O,{maxWidth:`xs`,children:[(0,j.jsxs)(i,{elevation:0,sx:{border:`1px solid`,borderColor:`divider`,p:{xs:4,sm:5}},children:[(0,j.jsx)(o,{component:`h1`,variant:`h4`,sx:{fontWeight:700},children:y()}),(0,j.jsx)(o,{color:`textSecondary`,sx:{mt:1,mb:4},children:n(`registerUi.Register.subtitle`)}),t||r?(0,j.jsx)(h,{action:t,errorMessage:r}):null,(0,j.jsx)(w,{checkEmailAvailabilityAction:e,initialRequestOtpState:a,requestOtpAction:l,submitOtpAction:d,turnstileSiteKey:f}),(0,j.jsxs)(o,{color:`textSecondary`,sx:{mt:3,textAlign:`center`},children:[n(`registerUi.Register.hasAccount`),` `,(0,j.jsx)(E,{href:s,children:n(`registerUi.Register.login`)})]})]}),(0,j.jsx)(p,{})]})})}var j,M=e((()=>{j=t(),l(),k(),D(),a(),s(),d(),f(),m(),x(),v(),r(),A.__docgenInfo={description:``,methods:[],displayName:`RegisterTemplate`,props:{checkEmailAvailabilityAction:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(
  email: string,
) => Promise<RegisterEmailAvailabilityState>`,signature:{arguments:[{type:{name:`string`},name:`email`}],return:{name:`Promise`,elements:[{name:`RegisterEmailAvailabilityState`}],raw:`Promise<RegisterEmailAvailabilityState>`}}},description:``},googleAction:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => Promise<void>`,signature:{arguments:[],return:{name:`Promise`,elements:[{name:`void`}],raw:`Promise<void>`}}},description:``},googleErrorMessage:{required:!1,tsType:{name:`string`},description:``},initialRequestOtpState:{required:!1,tsType:{name:`RequestRegisterOtpActionState`},description:``},loginHref:{required:!1,tsType:{name:`string`},description:``,defaultValue:{value:`routePaths.login`,computed:!0}},requestOtpAction:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(
  prevState: RequestRegisterOtpActionState,
  formData: FormData,
) => Promise<RequestRegisterOtpActionState>`,signature:{arguments:[{type:{name:`RequestRegisterOtpActionState`},name:`prevState`},{type:{name:`FormData`},name:`formData`}],return:{name:`Promise`,elements:[{name:`RequestRegisterOtpActionState`}],raw:`Promise<RequestRegisterOtpActionState>`}}},description:``},submitOtpAction:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(
  prevState: SubmitRegisterOtpActionState,
  formData: FormData,
) => Promise<SubmitRegisterOtpActionState>`,signature:{arguments:[{type:{name:`SubmitRegisterOtpActionState`},name:`prevState`},{type:{name:`FormData`},name:`formData`}],return:{name:`Promise`,elements:[{name:`SubmitRegisterOtpActionState`}],raw:`Promise<SubmitRegisterOtpActionState>`}}},description:``},turnstileSiteKey:{required:!0,tsType:{name:`string`},description:``}}}}));async function N(){return{}}async function P(){return{available:!0}}async function F(){}async function I(){return{}}var L,R,z,B,V,H,U;e((()=>{L=t(),b(),_(),T(),M(),R={title:`Templates/Register/RegisterTemplate`,component:A,parameters:{nextjs:{appDirectory:!0,navigation:{pathname:`/register`}}},decorators:[e=>(S(),(0,L.jsx)(e,{}))],args:{checkEmailAvailabilityAction:P,googleAction:F,requestOtpAction:N,submitOtpAction:I,turnstileSiteKey:C}},z={name:`注册页面`},B={name:`含验证码错误提示`,args:{initialRequestOtpState:{error:g.resendFailed}}},V={name:`含 Google 登录错误提示`,args:{googleErrorMessage:`Google 登录未完成，请重新尝试或改用邮箱方式。`}},H={name:`含成功提示`,args:{initialRequestOtpState:{success:`验证码已发送。`}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "注册页面"
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "含验证码错误提示",
  args: {
    initialRequestOtpState: {
      error: registerOtpMessages.resendFailed
    }
  }
}`,...B.parameters?.docs?.source}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "含 Google 登录错误提示",
  args: {
    googleErrorMessage: "Google 登录未完成，请重新尝试或改用邮箱方式。"
  }
}`,...V.parameters?.docs?.source}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "含成功提示",
  args: {
    initialRequestOtpState: {
      success: "验证码已发送。"
    }
  }
}`,...H.parameters?.docs?.source}}},U=[`Default`,`WithError`,`WithGoogleError`,`WithSuccess`]}))();export{z as Default,B as WithError,V as WithGoogleError,H as WithSuccess,U as __namedExportsOrder,R as default};