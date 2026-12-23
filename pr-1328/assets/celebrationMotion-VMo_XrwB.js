import{i as e}from"./preload-helper-D2yxXLVK.js";import{mt as t}from"./DefaultPropsProvider-BKxRfWYI.js";import{t as n}from"./styles-CVRvMqPM.js";import{r,t as i}from"./prefersReducedMotion-BhpA0qqe.js";var a,o,s,c,l,u,d,f,p,m=e((()=>{n(),i(),a=t`
  0% { opacity: 0; transform: scale(0.72); }
  60% { opacity: 1; transform: scale(1.06); }
  100% { transform: scale(1); }
`,o=t`
  from { opacity: 0; }
  to { opacity: 1; }
`,s=t`
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.55; transform: scale(1.5); }
`,c=t`
  0%, 100% { transform: scaleX(1); }
  50% { transform: scaleX(-1); }
`,l=t`
  0%, 100% { transform: scale(1); }
  30% { transform: scale(1.25); }
  60% { transform: scale(0.95); }
`,u=t`
  from { stroke-dashoffset: 60; }
  to { stroke-dashoffset: 0; }
`,d=`cubic-bezier(0.34, 1.56, 0.64, 1)`,f={animation:`${a} 500ms ${d} both`,[`@media ${r}`]:{animation:`${o} 150ms ease-out both`}},p={twinkle:e=>({animation:`${s} 700ms ease-in-out ${e}ms 2`,transformBox:`fill-box`,transformOrigin:`center`}),flip:{animation:`${c} 600ms ease-in-out 450ms`,transformBox:`fill-box`,transformOrigin:`center`},beat:{animation:`${l} 600ms ease-out 550ms`,transformBox:`fill-box`,transformOrigin:`center`},draw:{animation:`${u} 400ms ease-out 300ms both`,strokeDasharray:60},reduced:{[`@media ${r}`]:{"& *":{animation:`none !important`}}}}}));export{f as n,m as r,p as t};