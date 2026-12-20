import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{$ as i,At as a,Nt as o,Pt as s,R as c,a as l,et as u,ft as d,jt as f,mt as p,nt as m,r as ee,rt as h,t as g,z as te}from"./DefaultPropsProvider-BKxRfWYI.js";import{i as _,n as v,r as y,t as b}from"./createSimplePaletteValueFilter-DY5Yb2e8.js";import{n as ne}from"./zero-styled-CgFC_6hd.js";import{n as x,t as re}from"./memoTheme-DnvcFNib.js";import{i as S,o as ie,t as C}from"./utils-DIk0ymYl.js";import{n as w,t as ae}from"./Typography-uvHTT8D_.js";import{n as oe,t as se}from"./Box-CW5QqM7g.js";import{a as ce,i as le,n as ue,t as T}from"./theme-CCrm2qqP.js";import{v as de,y as fe}from"./iframe-CATNjBjk.js";import{n as E,t as pe}from"./Stack-CedAN9w3.js";import{n as me,t as he}from"./SoftCard-BAxMz7gv.js";import{n as ge,t as _e}from"./PrimaryActionButton-DGjplMZt.js";import{s as ve,t as ye}from"./ledgerSetupMessages-COzRMCkW.js";import{n as be,t as xe}from"./LedgerSetupAbandonButton-DRKli8WY.js";import{a as Se,o as Ce}from"./ledgerSetupWizardSteps-BMnLBldq.js";import{n as we,t as Te}from"./ledgerSetupProgressSummary-B5zLbLsI.js";function Ee(e){return h(`MuiLinearProgress`,e)}var D=t((()=>{i(),m(),u(`MuiLinearProgress`,[`root`,`colorPrimary`,`colorSecondary`,`determinate`,`indeterminate`,`buffer`,`query`,`dashed`,`bar`,`bar1`,`bar2`])})),O,k,A,j,M,N,P,F,I,L,R,z,B,V,H,U,W,De=t((()=>{O=e(n(),1),s(),a(),c(),ne(),re(),v(),g(),_(),ie(),D(),k=r(),A=4,j={},M=p`
  0% {
    left: -35%;
    right: 100%;
  }

  60% {
    left: 100%;
    right: -90%;
  }

  100% {
    left: 100%;
    right: -90%;
  }
`,N=typeof M==`string`?null:d`
        animation: ${M} 2.1s cubic-bezier(0.65, 0.815, 0.735, 0.395) infinite;
      `,P=p`
  0% {
    left: -200%;
    right: 100%;
  }

  60% {
    left: 107%;
    right: -8%;
  }

  100% {
    left: 107%;
    right: -8%;
  }
`,F=typeof P==`string`?null:d`
        animation: ${P} 2.1s cubic-bezier(0.165, 0.84, 0.44, 1) 1.15s infinite;
      `,I=p`
  0% {
    opacity: 1;
    background-position: 0 -23px;
  }

  60% {
    opacity: 0;
    background-position: 0 -23px;
  }

  100% {
    opacity: 1;
    background-position: -200px -23px;
  }
`,L=typeof I==`string`?null:d`
        animation: ${I} 3s infinite linear;
      `,R=e=>{let{classes:t,variant:n,color:r}=e;return f({root:[`root`,`color${y(r)}`,n],dashed:[`dashed`],bar1:[`bar`,`bar1`],bar2:[`bar`,`bar2`,n===`buffer`&&`color${y(r)}`]},Ee,t)},z=(e,t)=>e.vars?e.vars.palette.LinearProgress[`${t}Bg`]:e.palette.mode===`light`?e.lighten(e.palette[t].main,.62):e.darken(e.palette[t].main,.5),B=l(`span`,{name:`MuiLinearProgress`,slot:`Root`,overridesResolver:(e,t)=>{let{ownerState:n}=e;return[t.root,t[`color${y(n.color)}`],t[n.variant]]}})(x(({theme:e})=>({position:`relative`,overflow:`hidden`,display:`block`,height:4,zIndex:0,"@media print":{colorAdjust:`exact`},variants:[...Object.entries(e.palette).filter(b()).map(([t])=>({props:{color:t},style:{backgroundColor:z(e,t)}})),{props:({ownerState:e})=>e.color===`inherit`&&e.variant!==`buffer`,style:{"&::before":{content:`""`,position:`absolute`,left:0,top:0,right:0,bottom:0,backgroundColor:`currentColor`,opacity:.3}}},{props:{variant:`buffer`},style:{backgroundColor:`transparent`}},{props:{variant:`query`},style:{transform:`rotate(180deg)`}}]}))),V=l(`span`,{name:`MuiLinearProgress`,slot:`Dashed`})(x(({theme:e})=>({position:`absolute`,marginTop:0,height:`100%`,width:`100%`,backgroundSize:`10px 10px`,backgroundPosition:`0 -23px`,variants:[{props:{color:`inherit`},style:{opacity:.3,backgroundImage:`radial-gradient(currentColor 0%, currentColor 16%, transparent 42%)`}},...Object.entries(e.palette).filter(b()).map(([t])=>{let n=z(e,t);return{props:{color:t},style:{backgroundImage:`radial-gradient(${n} 0%, ${n} 16%, transparent 42%)`}}})]})),L||{animation:`${I} 3s infinite linear`},x(({theme:e})=>C(e,{animation:`none`})||j)),H=l(`span`,{name:`MuiLinearProgress`,slot:`Bar1`,overridesResolver:(e,t)=>[t.bar,t.bar1]})(x(({theme:e})=>{let t=C(e,{animation:`none`,left:`30%`,right:`auto`,width:`40%`});return{width:`100%`,position:`absolute`,left:0,bottom:0,top:0,...S(e,`transform`,{duration:`0.2s`,easing:`linear`}),transformOrigin:`left`,variants:[{props:{color:`inherit`},style:{backgroundColor:`currentColor`}},...Object.entries(e.palette).filter(b()).map(([t])=>({props:{color:t},style:{backgroundColor:(e.vars||e).palette[t].main}})),{props:{variant:`determinate`},style:{...S(e,`transform`,{duration:`.${A}s`,easing:`linear`})}},{props:{variant:`buffer`},style:{zIndex:1,...S(e,`transform`,{duration:`.${A}s`,easing:`linear`})}},{props:({ownerState:e})=>e.variant===`indeterminate`||e.variant===`query`,style:{width:`auto`}},{props:({ownerState:e})=>e.variant===`indeterminate`||e.variant===`query`,style:N||{animation:`${M} 2.1s cubic-bezier(0.65, 0.815, 0.735, 0.395) infinite`}},...t?[{props:({ownerState:e})=>e.variant===`indeterminate`||e.variant===`query`,style:t}]:[]]}})),U=l(`span`,{name:`MuiLinearProgress`,slot:`Bar2`,overridesResolver:(e,t)=>[t.bar,t.bar2]})(x(({theme:e})=>{let t=C(e,{animation:`none`,display:`none`});return{width:`100%`,position:`absolute`,left:0,bottom:0,top:0,...S(e,`transform`,{duration:`0.2s`,easing:`linear`}),transformOrigin:`left`,variants:[...Object.entries(e.palette).filter(b()).map(([t])=>({props:{color:t},style:{"--LinearProgressBar2-barColor":(e.vars||e).palette[t].main}})),{props:({ownerState:e})=>e.variant!==`buffer`&&e.color!==`inherit`,style:{backgroundColor:`var(--LinearProgressBar2-barColor, currentColor)`}},{props:({ownerState:e})=>e.variant!==`buffer`&&e.color===`inherit`,style:{backgroundColor:`currentColor`}},{props:{color:`inherit`},style:{opacity:.3}},...Object.entries(e.palette).filter(b()).map(([t])=>({props:{color:t,variant:`buffer`},style:{backgroundColor:z(e,t),...S(e,`transform`,{duration:`.${A}s`,easing:`linear`})}})),{props:({ownerState:e})=>e.variant===`indeterminate`||e.variant===`query`,style:{width:`auto`}},{props:({ownerState:e})=>e.variant===`indeterminate`||e.variant===`query`,style:F||{animation:`${P} 2.1s cubic-bezier(0.165, 0.84, 0.44, 1) 1.15s infinite`}},...t?[{props:({ownerState:e})=>e.variant===`indeterminate`||e.variant===`query`,style:t}]:[]]}})),W=O.forwardRef(function(e,t){let n=ee({props:e,name:`MuiLinearProgress`}),{className:r,color:i=`primary`,max:a,min:s,value:c,valueBuffer:l,variant:u=`indeterminate`,...d}=n,f={...n,color:i,variant:u},p=s??0,m=a??100,h=R(f),g=te(),_={},v={bar1:{},bar2:{}};if((u===`determinate`||u===`buffer`)&&c!==void 0){let e=m-p,t=(c-p)/e*100-100;g&&(t=-t),v.bar1.transform=e>0?`translateX(${t}%)`:`translateX(-100%)`,_[`aria-valuenow`]=c,_[`aria-valuemin`]=p,_[`aria-valuemax`]=m}if(u===`buffer`&&l!==void 0){let e=m-p,t=(l-p)/e*100-100;g&&(t=-t),v.bar2.transform=e>0?`translateX(${t}%)`:`translateX(-100%)`}return(0,k.jsxs)(B,{className:o(h.root,r),ownerState:f,role:`progressbar`,..._,ref:t,...d,children:[u===`buffer`?(0,k.jsx)(V,{className:h.dashed,ownerState:f}):null,(0,k.jsx)(H,{className:h.bar1,ownerState:f,style:v.bar1}),u===`determinate`?null:(0,k.jsx)(U,{className:h.bar2,ownerState:f,style:v.bar2})]})})})),Oe=t((()=>{De(),D(),D()}));function G({abandonAction:e,onAbandoned:t,onContinue:n,pending:r=!1,setup:i}){let[a,o]=(0,q.useState)(!1),s=Te(i.step),c=J.continueCardTitle(i.name);return(0,K.jsx)(he,{"aria-label":c,component:`section`,sx:X,children:(0,K.jsxs)(E,{spacing:1.75,children:[(0,K.jsxs)(E,{direction:`row`,spacing:1.5,sx:{alignItems:`center`},children:[(0,K.jsx)(oe,{"aria-hidden":`true`,sx:Z,children:(0,K.jsx)(Se,{})}),(0,K.jsxs)(E,{spacing:.4,sx:{flex:1,minWidth:0},children:[(0,K.jsx)(w,{component:`h2`,sx:Q,children:c}),(0,K.jsx)(w,{color:`textSecondary`,variant:`body2`,children:s.description})]})]}),(0,K.jsxs)(E,{direction:`row`,spacing:1.25,sx:{alignItems:`center`},children:[(0,K.jsx)(W,{"aria-label":J.progressLabel,"aria-valuetext":s.stepCountText,sx:ke,value:Math.round(s.ratio*100),variant:`determinate`}),(0,K.jsx)(w,{color:`textSecondary`,sx:$,children:s.stepCountText})]}),(0,K.jsx)(_e,{disabled:a,fullWidth:!0,onClick:n,pending:r,pendingLabel:de.continue,children:J.continue}),(0,K.jsx)(xe,{onBusyChange:o,action:e,ledgerId:i.id,ledgerName:i.name,onSuccess:t})]})})}var K,q,J,Y,X,Z,Q,ke,$,Ae=t((()=>{K=r(),q=e(n()),Ce(),se(),Oe(),pe(),ae(),be(),ge(),me(),ye(),fe(),we(),ue(),le(),J=ve,Y=`var(--user-theme-field-card-selected-border)`,X={backgroundColor:`var(--user-theme-field-card-selected-bg)`,borderRadius:`${T.radius.xl}px`,p:2},Z={alignItems:`center`,bgcolor:`var(--user-theme-card-bg)`,borderRadius:`50%`,color:Y,display:`inline-flex`,flexShrink:0,height:52,justifyContent:`center`,width:52,"& .MuiSvgIcon-root":{fontSize:30}},Q={...ce.cardTitle,fontSize:17,fontWeight:900,overflowWrap:`anywhere`},ke={bgcolor:`var(--user-theme-card-bg)`,borderRadius:`${T.radius.full}px`,flex:1,height:6,"& .MuiLinearProgress-bar":{bgcolor:Y,borderRadius:`${T.radius.full}px`}},$={flexShrink:0,fontSize:12,fontWeight:700},G.__docgenInfo={description:`首页「继续创建」卡片：当前没有已完成账本、但有创建中账本时显示。`,methods:[],displayName:`LedgerSetupContinueCard`,props:{abandonAction:{required:!0,tsType:{name:`LedgerSetupAbandonAction`},description:``},onAbandoned:{required:!0,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:``},onContinue:{required:!0,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:``},pending:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`false`,computed:!1}},setup:{required:!0,tsType:{name:`LedgerSetupInProgressSummary`},description:``}}}}));export{Ae as n,G as t};