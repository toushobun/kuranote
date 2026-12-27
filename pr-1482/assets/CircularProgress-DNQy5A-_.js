import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{$ as i,At as a,Nt as o,Pt as s,et as c,ft as l,jt as u,mt as d,n as f,nt as p,rt as m}from"./styled-CDIIgXzp.js";import{n as h,t as g}from"./capitalize-DAhAha2o.js";import{n as _}from"./zero-styled-BJB9SmYu.js";import{n as v,t as y}from"./memoTheme-Bo7zO9a-.js";import{r as b,t as x}from"./DefaultPropsProvider-DNq9f8Bv.js";import{i as S,o as C,t as w}from"./utils-DIk0ymYl.js";import{n as T,t as E}from"./createSimplePaletteValueFilter-88pE_DMp.js";function D(e){return m(`MuiCircularProgress`,e)}var O=t((()=>{i(),p(),c(`MuiCircularProgress`,[`root`,`determinate`,`indeterminate`,`colorPrimary`,`colorSecondary`,`svg`,`track`,`circle`,`circleDisableShrink`])})),k,A,j,M,N,P,F,I,L,R,z,B,V,H=t((()=>{k=e(n(),1),s(),a(),_(),y(),x(),h(),T(),C(),O(),A=r(),j=44,M=d`
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
`,N=d`
  0% {
    stroke-dasharray: 1px, 200px;
    stroke-dashoffset: 0;
  }

  50% {
    stroke-dasharray: 100px, 200px;
    stroke-dashoffset: -15px;
  }

  100% {
    stroke-dasharray: 1px, 200px;
    stroke-dashoffset: -126px;
  }
`,P=typeof M==`string`?null:l`
        animation: ${M} 1.4s linear infinite;
      `,F=typeof N==`string`?null:l`
        animation: ${N} 1.4s ease-in-out infinite;
      `,I=e=>{let{classes:t,variant:n,color:r,disableShrink:i}=e;return u({root:[`root`,n,`color${g(r)}`],svg:[`svg`],track:[`track`],circle:[`circle`,i&&`circleDisableShrink`]},D,t)},L=f(`span`,{name:`MuiCircularProgress`,slot:`Root`,overridesResolver:(e,t)=>{let{ownerState:n}=e;return[t.root,t[n.variant],t[`color${g(n.color)}`]]}})(v(({theme:e})=>{let t=w(e,{animation:`none`});return{display:`inline-block`,variants:[{props:{variant:`determinate`},style:{...S(e,`transform`)}},{props:{variant:`indeterminate`},style:P||{animation:`${M} 1.4s linear infinite`}},...t?[{props:{variant:`indeterminate`},style:t}]:[],...Object.entries(e.palette).filter(E()).map(([t])=>({props:{color:t},style:{color:(e.vars||e).palette[t].main}}))]}})),R=f(`svg`,{name:`MuiCircularProgress`,slot:`Svg`})({display:`block`}),z=f(`circle`,{name:`MuiCircularProgress`,slot:`Circle`,overridesResolver:(e,t)=>{let{ownerState:n}=e;return[t.circle,n.disableShrink&&t.circleDisableShrink]}})(v(({theme:e})=>{let t=w(e,{animation:`none`});return{stroke:`currentColor`,variants:[{props:{variant:`determinate`},style:{...S(e,`stroke-dashoffset`)}},{props:{variant:`indeterminate`},style:{strokeDasharray:`80px, 200px`,strokeDashoffset:0}},{props:({ownerState:e})=>e.variant===`indeterminate`&&!e.disableShrink,style:F||{animation:`${N} 1.4s ease-in-out infinite`}},...t?[{props:({ownerState:e})=>e.variant===`indeterminate`&&!e.disableShrink,style:t}]:[]]}})),B=f(`circle`,{name:`MuiCircularProgress`,slot:`Track`})(v(({theme:e})=>({stroke:`currentColor`,opacity:(e.vars||e).palette.action.activatedOpacity}))),V=k.forwardRef(function(e,t){let n=b({props:e,name:`MuiCircularProgress`}),{className:r,color:i=`primary`,disableShrink:a=!1,enableTrackSlot:s=!1,min:c,max:l,size:u=40,style:d,thickness:f=3.6,value:p=n.min??0,variant:m=`indeterminate`,...h}=n,g=c??0,_=l??100,v={...n,color:i,disableShrink:a,size:u,thickness:f,value:p,variant:m,enableTrackSlot:s},y=I(v),x={},S={},C={};if(m===`determinate`){let e=2*Math.PI*((j-f)/2),t=_-g;x.strokeDasharray=e.toFixed(3),x.strokeDashoffset=t>0?`${((_-p)/t*e).toFixed(3)}px`:`${e.toFixed(3)}px`,S.transform=`rotate(-90deg)`,C[`aria-valuenow`]=p,C[`aria-valuemin`]=g,C[`aria-valuemax`]=_}return(0,A.jsx)(L,{className:o(y.root,r),style:{width:u,height:u,...S,...d},ownerState:v,ref:t,role:`progressbar`,...C,...h,children:(0,A.jsxs)(R,{className:y.svg,ownerState:v,viewBox:`${j/2} ${j/2} ${j} ${j}`,children:[s?(0,A.jsx)(B,{className:y.track,ownerState:v,cx:j,cy:j,r:(j-f)/2,fill:`none`,strokeWidth:f,"aria-hidden":`true`}):null,(0,A.jsx)(z,{className:y.circle,style:x,ownerState:v,cx:j,cy:j,r:(j-f)/2,fill:`none`,strokeWidth:f})]})})})})),U=t((()=>{H(),O(),O()}));export{V as n,H as r,U as t};