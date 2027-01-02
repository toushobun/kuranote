import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./translate-B3NDR_qg.js";import{n as i,t as a}from"./Paper-DXmb4iX3.js";import{n as o,t as s}from"./Typography-B-bBDio_.js";import{n as c,t as l}from"./Box-CkNDFXJd.js";import{S as u,l as d}from"./paths-4egv5W5H.js";import{n as f,t as p}from"./GoogleAuthSection-ClRq900U.js";import{o as m,t as h}from"./auth-DOZP5HxG.js";import{a as g,i as _}from"./appName-ConakP2E.js";import{a as v,i as y,n as b,o as x,r as S,t as C}from"./turnstileTestDouble-XBSoG9xv.js";import{n as w,t as T}from"./Link-B4RWcxzh.js";import{n as E,t as D}from"./Container-BBDdiR6s.js";function O({checkEmailAvailabilityAction:e,googleAction:t,googleErrorMessage:r,initialRequestOtpState:a,loginHref:s=u.login,requestOtpAction:l,submitOtpAction:d,turnstileSiteKey:f}){return(0,k.jsx)(c,{component:`main`,sx:{alignItems:`center`,display:`flex`,minHeight:`100vh`,py:8},children:(0,k.jsx)(E,{maxWidth:`xs`,children:(0,k.jsxs)(i,{elevation:0,sx:{border:`1px solid`,borderColor:`divider`,p:{xs:4,sm:5}},children:[(0,k.jsx)(o,{component:`h1`,variant:`h4`,sx:{fontWeight:700},children:_()}),(0,k.jsx)(o,{color:`textSecondary`,sx:{mt:1,mb:4},children:n(`registerUi.Register.subtitle`)}),t||r?(0,k.jsx)(p,{action:t,errorMessage:r}):null,(0,k.jsx)(S,{checkEmailAvailabilityAction:e,initialRequestOtpState:a,requestOtpAction:l,submitOtpAction:d,turnstileSiteKey:f}),(0,k.jsxs)(o,{color:`textSecondary`,sx:{mt:3,textAlign:`center`},children:[n(`registerUi.Register.hasAccount`),` `,(0,k.jsx)(w,{href:s,children:n(`registerUi.Register.login`)})]})]})})})}var k,A=e((()=>{k=t(),l(),D(),T(),a(),s(),d(),f(),y(),g(),r(),O.__docgenInfo={description:``,methods:[],displayName:`RegisterTemplate`,props:{checkEmailAvailabilityAction:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(
  email: string,
) => Promise<RegisterEmailAvailabilityState>`,signature:{arguments:[{type:{name:`string`},name:`email`}],return:{name:`Promise`,elements:[{name:`RegisterEmailAvailabilityState`}],raw:`Promise<RegisterEmailAvailabilityState>`}}},description:``},googleAction:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => Promise<void>`,signature:{arguments:[],return:{name:`Promise`,elements:[{name:`void`}],raw:`Promise<void>`}}},description:``},googleErrorMessage:{required:!1,tsType:{name:`string`},description:``},initialRequestOtpState:{required:!1,tsType:{name:`RequestRegisterOtpActionState`},description:``},loginHref:{required:!1,tsType:{name:`string`},description:``,defaultValue:{value:`routePaths.login`,computed:!0}},requestOtpAction:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(
  prevState: RequestRegisterOtpActionState,
  formData: FormData,
) => Promise<RequestRegisterOtpActionState>`,signature:{arguments:[{type:{name:`RequestRegisterOtpActionState`},name:`prevState`},{type:{name:`FormData`},name:`formData`}],return:{name:`Promise`,elements:[{name:`RequestRegisterOtpActionState`}],raw:`Promise<RequestRegisterOtpActionState>`}}},description:``},submitOtpAction:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(
  prevState: SubmitRegisterOtpActionState,
  formData: FormData,
) => Promise<SubmitRegisterOtpActionState>`,signature:{arguments:[{type:{name:`SubmitRegisterOtpActionState`},name:`prevState`},{type:{name:`FormData`},name:`formData`}],return:{name:`Promise`,elements:[{name:`SubmitRegisterOtpActionState`}],raw:`Promise<SubmitRegisterOtpActionState>`}}},description:``},turnstileSiteKey:{required:!0,tsType:{name:`string`},description:``}}}}));async function j(){return{}}async function M(){return{available:!0}}async function N(){}async function P(){return{}}var F,I,L,R,z,B,V;e((()=>{F=t(),v(),h(),C(),A(),I={title:`Templates/Register/RegisterTemplate`,component:O,parameters:{nextjs:{appDirectory:!0,navigation:{pathname:`/register`}}},decorators:[e=>(b(),(0,F.jsx)(e,{}))],args:{checkEmailAvailabilityAction:M,googleAction:N,requestOtpAction:j,submitOtpAction:P,turnstileSiteKey:x}},L={name:`注册页面`},R={name:`含验证码错误提示`,args:{initialRequestOtpState:{error:m.resendFailed}}},z={name:`含 Google 登录错误提示`,args:{googleErrorMessage:`Google 登录未完成，请重新尝试或改用邮箱方式。`}},B={name:`含成功提示`,args:{initialRequestOtpState:{success:`验证码已发送。`}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "注册页面"
}`,...L.parameters?.docs?.source}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "含验证码错误提示",
  args: {
    initialRequestOtpState: {
      error: registerOtpMessages.resendFailed
    }
  }
}`,...R.parameters?.docs?.source}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "含 Google 登录错误提示",
  args: {
    googleErrorMessage: "Google 登录未完成，请重新尝试或改用邮箱方式。"
  }
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "含成功提示",
  args: {
    initialRequestOtpState: {
      success: "验证码已发送。"
    }
  }
}`,...B.parameters?.docs?.source}}},V=[`Default`,`WithError`,`WithGoogleError`,`WithSuccess`]}))();export{L as Default,R as WithError,z as WithGoogleError,B as WithSuccess,V as __namedExportsOrder,I as default};