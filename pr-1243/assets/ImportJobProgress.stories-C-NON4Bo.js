import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-uvHTT8D_.js";import{a as o,c as s,i as c}from"./paths-G3aWloZa.js";import{L as l,R as u,b as d,x as f}from"./iframe-CSc3GXa3.js";import{n as p,t as m}from"./Stack-CedAN9w3.js";import{n as h,t as g}from"./SettingsPageLayout-BvXlaqhw.js";import{d as _,f as v,p as y}from"./dataImportExportMessages-7YgLH28D.js";import{j as b,t as x}from"./dataImport-JbTKtqnc.js";import{n as S,t as C}from"./DataImportExecutionStatus-CQg8DG5n.js";import{a as w,c as T,l as E,n as D,o as O,r as k,s as A}from"./ImportJobProgressCard-BcDYM2A7.js";function j({initialJob:e,ledgerId:t,loadJobAction:n,stopJobAction:r}){let[i,a]=(0,M.useState)(e),[o,s]=(0,M.useState)(!1),[l,u]=(0,M.useState)(null),[d,f]=(0,M.useState)(!1),p=i.status===`running`,m=d&&i.status===`stopped`;async function h(){let e=await n(i.id).catch(()=>null);e?.job&&a(e.job)}let g=(0,M.useEffectEvent)(h),_=(0,M.useEffectEvent)(()=>{fetch(c(i.id,t),{method:`POST`}).catch(()=>void 0)});(0,M.useEffect)(()=>{if(!p)return;_();let e=window.setInterval(()=>{g()},N),t=window.setInterval(_,P);function n(){document.visibilityState===`visible`&&(g(),_())}return document.addEventListener(`visibilitychange`,n),()=>{window.clearInterval(e),window.clearInterval(t),document.removeEventListener(`visibilitychange`,n)}},[p]),(0,M.useEffect)(()=>{if(!m)return;let e=window.setInterval(()=>{g()},N),t=window.setTimeout(()=>window.clearInterval(e),F);return()=>{window.clearInterval(e),window.clearTimeout(t)}},[m]);async function v(){s(!0),u(null);try{let e=await r(i.id);if(e.error){u(e.error);return}f(!0),await h()}catch{u(b.stopFailed)}finally{s(!1)}}return{job:i,stop:v,stopError:l,stopping:o}}var M,N,P,F,I=t((()=>{M=e(n()),o(),x(),N=2e3,P=2e4,F=120*1e3}));function L(e){let{job:t,stop:n,stopError:r,stopping:a}=j(e);return(0,R.jsx)(g,{back:{href:s.settingsData,label:_.backToEntry},title:v.pageTitle,children:(0,R.jsxs)(p,{spacing:2,children:[(0,R.jsx)(D,{job:t}),t.status===`running`?(0,R.jsxs)(R.Fragment,{children:[(0,R.jsx)(u,{severity:`info`,children:v.leaveHint}),r?(0,R.jsx)(u,{severity:`error`,children:r}):null,(0,R.jsxs)(p,{spacing:1,children:[(0,R.jsx)(d,{color:`error`,fullWidth:!0,onClick:n,pending:a,pendingLabel:v.stopPending,variant:`outlined`,children:v.stopButton}),(0,R.jsx)(i,{color:`textSecondary`,sx:{textAlign:`center`},variant:`body2`,children:v.stopHint})]})]}):null,t.status===`completed`||t.status===`stopped`?(0,R.jsx)(C,{result:O(t),summary:t.status===`stopped`?{severity:`info`,title:v.stoppedTitle(t.successCount,t.totalCount)}:void 0}):null]})})}var R,z=t((()=>{R=r(),l(),m(),a(),f(),y(),o(),S(),k(),h(),w(),I(),L.__docgenInfo={description:`后台导入（#1242）的进度页：导入中可以离开或停止，结束后显示导入结果。`,methods:[],displayName:`ImportJobProgressTemplate`,props:{initialJob:{required:!0,tsType:{name:`ImportJobView`},description:``},ledgerId:{required:!0,tsType:{name:`string`},description:``},loadJobAction:{required:!0,tsType:{name:`LoadImportJobAction`},description:``},stopJobAction:{required:!0,tsType:{name:`StopImportJobAction`},description:``}}}})),B,V,H,U,W,G,K;t((()=>{A(),z(),B=E(),V={title:`Templates/Settings/ImportJobProgressTemplate`,component:L,args:{initialJob:B,ledgerId:`00000000-0000-4000-8000-000000000032`,loadJobAction:async()=>({job:B}),stopJobAction:async()=>({})}},H={name:`导入中`},U={name:`完成（部分失败）`,args:{initialJob:T()}},W={name:`完成（全部成功）`,args:{initialJob:T({details:[],failureCount:0,successCount:122})}},G={name:`已停止`,args:{initialJob:E({finishedAt:`2026-12-20T16:50:00.000Z`,status:`stopped`})}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "导入中"
}`,...H.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "完成（部分失败）",
  args: {
    initialJob: makeFinishedImportJobView()
  }
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  name: "完成（全部成功）",
  args: {
    initialJob: makeFinishedImportJobView({
      details: [],
      failureCount: 0,
      successCount: 122
    })
  }
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "已停止",
  args: {
    initialJob: makeImportJobView({
      finishedAt: "2026-12-20T16:50:00.000Z",
      status: "stopped"
    })
  }
}`,...G.parameters?.docs?.source}}},K=[`Running`,`Partial`,`Completed`,`Stopped`]}))();export{W as Completed,U as Partial,H as Running,G as Stopped,K as __namedExportsOrder,V as default};