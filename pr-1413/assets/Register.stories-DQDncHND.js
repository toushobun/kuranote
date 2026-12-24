import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Paper-CRFBkkf5.js";import{n as i,t as a}from"./Typography-TqkYC-e7.js";import{n as o,t as s}from"./Box-B1nbfIRq.js";import{a as c,p as l}from"./paths-D0XviWE9.js";import{n as u,t as d}from"./GoogleAuthSection-DjILrPt_.js";import{n as f,t as p}from"./appName-i7zBJeWC.js";import{o as m,t as h}from"./auth-BOjEGD7d.js";import{a as g,i as _,n as v,o as y,r as b,t as x}from"./turnstileTestDouble-CG_-I6rk.js";import{n as S,t as C}from"./Link-BJqAUnJd.js";import{n as w,t as T}from"./Container-BJ3c-tMg.js";function E({checkEmailAvailabilityAction:e,googleAction:t,googleErrorMessage:r,initialRequestOtpState:a,loginHref:s=l.login,requestOtpAction:c,submitOtpAction:u,turnstileSiteKey:f}){return(0,D.jsx)(o,{component:`main`,sx:{alignItems:`center`,display:`flex`,minHeight:`100vh`,py:8},children:(0,D.jsx)(w,{maxWidth:`xs`,children:(0,D.jsxs)(n,{elevation:0,sx:{border:`1px solid`,borderColor:`divider`,p:{xs:4,sm:5}},children:[(0,D.jsx)(i,{component:`h1`,variant:`h4`,sx:{fontWeight:700},children:p}),(0,D.jsx)(i,{color:`textSecondary`,sx:{mt:1,mb:4},children:`创建账号后开始使用记账功能`}),t||r?(0,D.jsx)(d,{action:t,errorMessage:r}):null,(0,D.jsx)(b,{checkEmailAvailabilityAction:e,initialRequestOtpState:a,requestOtpAction:c,submitOtpAction:u,turnstileSiteKey:f}),(0,D.jsxs)(i,{color:`textSecondary`,sx:{mt:3,textAlign:`center`},children:[`已有账号？ `,(0,D.jsx)(S,{href:s,children:`登录`})]})]})})})}var D,O=e((()=>{D=t(),s(),T(),C(),r(),a(),c(),u(),_(),f(),E.__docgenInfo={description:``,methods:[],displayName:`RegisterTemplate`,props:{checkEmailAvailabilityAction:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(
  email: string,
) => Promise<RegisterEmailAvailabilityState>`,signature:{arguments:[{type:{name:`string`},name:`email`}],return:{name:`Promise`,elements:[{name:`RegisterEmailAvailabilityState`}],raw:`Promise<RegisterEmailAvailabilityState>`}}},description:``},googleAction:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => Promise<void>`,signature:{arguments:[],return:{name:`Promise`,elements:[{name:`void`}],raw:`Promise<void>`}}},description:``},googleErrorMessage:{required:!1,tsType:{name:`string`},description:``},initialRequestOtpState:{required:!1,tsType:{name:`RequestRegisterOtpActionState`},description:``},loginHref:{required:!1,tsType:{name:`string`},description:``,defaultValue:{value:`routePaths.login`,computed:!0}},requestOtpAction:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(
  prevState: RequestRegisterOtpActionState,
  formData: FormData,
) => Promise<RequestRegisterOtpActionState>`,signature:{arguments:[{type:{name:`RequestRegisterOtpActionState`},name:`prevState`},{type:{name:`FormData`},name:`formData`}],return:{name:`Promise`,elements:[{name:`RequestRegisterOtpActionState`}],raw:`Promise<RequestRegisterOtpActionState>`}}},description:``},submitOtpAction:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(
  prevState: SubmitRegisterOtpActionState,
  formData: FormData,
) => Promise<SubmitRegisterOtpActionState>`,signature:{arguments:[{type:{name:`SubmitRegisterOtpActionState`},name:`prevState`},{type:{name:`FormData`},name:`formData`}],return:{name:`Promise`,elements:[{name:`SubmitRegisterOtpActionState`}],raw:`Promise<SubmitRegisterOtpActionState>`}}},description:``},turnstileSiteKey:{required:!0,tsType:{name:`string`},description:``}}}}));async function k(){return{}}async function A(){return{available:!0}}async function j(){}async function M(){return{}}var N,P,F,I,L,R,z;e((()=>{N=t(),g(),h(),x(),O(),P={title:`Templates/Register/RegisterTemplate`,component:E,parameters:{nextjs:{appDirectory:!0,navigation:{pathname:`/register`}}},decorators:[e=>(v(),(0,N.jsx)(e,{}))],args:{checkEmailAvailabilityAction:A,googleAction:j,requestOtpAction:k,submitOtpAction:M,turnstileSiteKey:y}},F={name:`注册页面`},I={name:`含验证码错误提示`,args:{initialRequestOtpState:{error:m.resendFailed}}},L={name:`含 Google 登录错误提示`,args:{googleErrorMessage:`Google 登录未完成，请重新尝试或改用邮箱方式。`}},R={name:`含成功提示`,args:{initialRequestOtpState:{success:`验证码已发送。`}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  name: "注册页面"
}`,...F.parameters?.docs?.source}}},I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  name: "含验证码错误提示",
  args: {
    initialRequestOtpState: {
      error: registerOtpMessages.resendFailed
    }
  }
}`,...I.parameters?.docs?.source}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "含 Google 登录错误提示",
  args: {
    googleErrorMessage: "Google 登录未完成，请重新尝试或改用邮箱方式。"
  }
}`,...L.parameters?.docs?.source}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "含成功提示",
  args: {
    initialRequestOtpState: {
      success: "验证码已发送。"
    }
  }
}`,...R.parameters?.docs?.source}}},z=[`Default`,`WithError`,`WithGoogleError`,`WithSuccess`]}))();export{F as Default,I as WithError,L as WithGoogleError,R as WithSuccess,z as __namedExportsOrder,P as default};