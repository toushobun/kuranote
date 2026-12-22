const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./dataExportWorkbook-B5XLjqu8.js","./preload-helper-D2yxXLVK.js","./exceljs.min-CX-69ZIh.js","./dataImport-DDptdsB8.js","./transaction-BH_6vBLm.js","./zod-ZJM6B-cJ.js","./transactionAttachmentLimits-CU9akmh1.js","./sharedErrorMessages-1yTvmKpx.js","./transactionAmountInput-DQ1Yq6ll.js","./dataImportExportMessages-CksLRwWR.js","./account-CULIP-gp.js","./errors-CpZkqAG7.js","./ledger-CHBLtxS5.js","./formValidation-CKylcdjK.js","./themeColorTokens-wCph0L0K.js","./merchants-cHvTxZSV.js","./merchantText-q_640Xrt.js","./dataExport-DqIFsfq9.js","./appError-CzDbWkbV.js","./accounts-mApLickU.js","./accounts-B73scsUN.js","./ledgers-D9DK9N8n.js","./transactions-SoMGq8dk.js","./dateTime-D4bH2MPn.js"])))=>i.map(i=>d[i]);
import{c as e,i as t,n,t as r}from"./preload-helper-D2yxXLVK.js";import{t as i}from"./react-DAMDAfNa.js";import{t as a}from"./jsx-runtime-Dwpk6tgA.js";import{n as o,t as s}from"./ButtonBase-CsjFh23Y.js";import{n as c,t as l}from"./Typography-uvHTT8D_.js";import{n as u,t as d}from"./TextField-C4BdVfxg.js";import{n as f,t as p}from"./FormControlLabel-BxSlAaeK.js";import{a as m,l as h}from"./paths-u_JkRb7i.js";import{R as g,S as _,b as v,d as y,h as b,x,y as S,z as ee}from"./iframe-DQlN5k_n.js";import{n as te,t as C}from"./Chip-CoQNE_OF.js";import{n as w,t as T}from"./Stack-CedAN9w3.js";import{n as E,t as ne}from"./ChevronRightRounded-D1nnDKI6.js";import{n as D,t as O}from"./SectionCard-CDSfQXP8.js";import{n as re,t as ie}from"./CheckCircleRounded-CGloFNRE.js";import{n as ae,t as oe}from"./SettingsPageLayout-cc8moNQ-.js";import{n as se,t as k}from"./Switch-DdNLd6cO.js";import{d as ce,m as A,t as j}from"./dataImportExportMessages-CksLRwWR.js";import{n as le,t as ue}from"./RadioButtonUncheckedRounded-CzwIEQzf.js";import{i as M,n as de,r as fe,t as N}from"./dataExport-DqIFsfq9.js";import{n as pe,r as me,t as he}from"./saveFile-DG0hK1TM.js";function P(){let e={transactionAt:`2026-09-19T01:02:03.000Z`,recorderName:`历史记账人`,note:`=原样备注`,merchantId:`shop`};return{accounts:[{id:`cash`,name:`现金`,currency:`JPY`,type:`cash`,holder:{name:`小明`,displayColor:`sky`}},{id:`bank`,name:`存款`,currency:`JPY`,type:`bank`,holder:{name:`小红`,displayColor:`rose`}},{id:`none`,name:`公共账户`,currency:`CNY`,type:`other`,holder:null}],categories:[{id:`food`,name:`饮食`,parent_id:null,type:`expense`},{id:`lunch`,name:`午餐`,parent_id:`food`,type:`expense`},{id:`salary`,name:`工资`,parent_id:null,type:`income`}],merchants:[{id:`shop`,name:`商家展示名`,tagNames:[`餐饮`,`附近`]}],records:[{...e,id:`normal`,type:`normal`,items:[{categoryId:`lunch`,amount:`123.45`},{categoryId:`food`,amount:`50`},{categoryId:`salary`,amount:`10`}],payments:[{accountId:`cash`,amount:`163.45`}]},{...e,id:`transfer`,type:`transfer`,merchantId:null,items:[{accountId:`bank`,categoryId:null,amount:`300`,balanceDelta:`300`},{accountId:`cash`,categoryId:null,amount:`300`,balanceDelta:`-300`}]},{...e,id:`adjustment`,type:`balance_adjustment`,merchantId:null,items:[{accountId:`none`,categoryId:null,amount:`12.34`,balanceDelta:`-12.34`}]}]}}function ge(){return{accounts:[],categories:[],merchants:[],records:[]}}var F=t((()=>{}));function I(e,t=new Date){let n=e=>String(e).padStart(2,`0`),r=`${t.getFullYear()}${n(t.getMonth()+1)}${n(t.getDate())}`,i=`${n(t.getHours())}${n(t.getMinutes())}${n(t.getSeconds())}`;return`KuraNote-${e.replace(/[<>:"/\\|?*\u0000-\u001f]/g,`_`).replace(/[. ]+$/g,``)||j.fallbackLedgerName}-${r}-${i}.xlsx`}var _e=t((()=>{A()}));function ve(e){let t=(0,L.useRef)(!1),[n,i]=(0,L.useState)(!1),[a,o]=(0,L.useState)(null),[s,c]=(0,L.useState)(null),[l,u]=(0,L.useState)(``),[d,f]=(0,L.useState)(``),[p,m]=(0,L.useState)([`normal`,`transfer`,`balance_adjustment`]),h=!!(l&&d&&l>d),g=p.length>0&&!h;function _(e){m(t=>t.includes(e)?t.filter(t=>t!==e):[...t,e])}let[v,y]=(0,L.useState)(!1),[b,x]=(0,L.useState)(null);async function S(){if(!(t.current||!g)){t.current=!0,i(!0),o(null),c(null),x(null);try{let t=l?new Date(`${l}T00:00:00`):null,n=d?new Date(`${d}T00:00:00`):null;n&&n.setDate(n.getDate()+1);let i=await e({includePhotos:v,recordTypes:p,...t?{dateStart:t.toISOString()}:{},...n?{dateEnd:n.toISOString()}:{}});if(!i.data){o(i.error??M.exportFailed);return}let{buildDataExportWorkbook:a}=await r(async()=>{let{buildDataExportWorkbook:e}=await import(`./dataExportWorkbook-B5XLjqu8.js`);return{buildDataExportWorkbook:e}},__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23]),import.meta.url),s=v?await a(i.data,{onPhotoProgress:(e,t)=>{t>0&&x({done:e,total:t})}}):await a(i.data),u=I(i.ledgerName);pe(new Blob([s],{type:me}),u),c(u)}catch(e){o(e instanceof fe||e instanceof de?e.message:M.downloadFailed)}finally{t.current=!1,i(!1),x(null)}}}return{includePhotos:v,setIncludePhotos:y,photoProgress:b,isExporting:n,error:a,downloadedFile:s,startDate:l,setStartDate:u,endDate:d,setEndDate:f,recordTypes:p,toggleRecordType:_,canExport:g,invalidDateRange:h,handleExport:S,closeError:()=>o(null)}}var L,ye=t((()=>{L=e(i()),_e(),N(),he(),n()}));function R({exportAction:e}){let[t,n]=(0,B.useState)(!1),{includePhotos:r,setIncludePhotos:i,photoProgress:a,isExporting:s,error:l,downloadedFile:d,startDate:p,setStartDate:m,endDate:g,setEndDate:_,recordTypes:v,toggleRecordType:b,canExport:C,invalidDateRange:T,handleExport:E,closeError:D}=ve(e);return(0,z.jsxs)(oe,{back:{href:h.settingsData,label:ce.backToEntry},title:j.title,subtitle:j.subtitle,children:[(0,z.jsxs)(w,{spacing:2.5,children:[(0,z.jsx)(O,{children:(0,z.jsxs)(w,{spacing:1.5,children:[(0,z.jsx)(c,{sx:{fontWeight:700},children:j.scopeTitle}),(0,z.jsxs)(o,{"aria-expanded":t,disabled:s,onClick:()=>n(e=>!e),sx:{justifyContent:`space-between`,width:`100%`,borderRadius:1,py:1,textAlign:`left`,gap:1},children:[(0,z.jsx)(c,{variant:`body2`,sx:{flexShrink:0},children:j.dateRange}),(0,z.jsxs)(w,{direction:`row`,spacing:.5,sx:{alignItems:`center`,color:`text.secondary`},children:[(0,z.jsx)(c,{variant:`body2`,sx:{textAlign:`right`},children:j.dateSummary(p,g)}),(0,z.jsx)(ne,{fontSize:`small`})]})]}),t?(0,z.jsxs)(w,{direction:`row`,spacing:1,children:[(0,z.jsx)(u,{fullWidth:!0,size:`small`,type:`date`,label:j.startDate,value:p,onChange:e=>m(e.target.value),disabled:s,slotProps:{inputLabel:{shrink:!0}}}),(0,z.jsx)(u,{fullWidth:!0,size:`small`,type:`date`,label:j.endDate,value:g,error:T,helperText:T?j.invalidDateRange:void 0,onChange:e=>_(e.target.value),disabled:s,slotProps:{inputLabel:{shrink:!0}}})]}):T?(0,z.jsx)(c,{variant:`caption`,color:`error`,children:j.invalidDateRange}):null,(0,z.jsx)(c,{variant:`body2`,children:j.recordTypesTitle}),(0,z.jsx)(w,{direction:`row`,useFlexGap:!0,spacing:.5,sx:{flexWrap:`wrap`},children:[`normal`,`transfer`,`balance_adjustment`].map(e=>{let t=v.includes(e);return(0,z.jsx)(te,{role:`checkbox`,"aria-checked":t,label:j.recordTypes[e],icon:t?(0,z.jsx)(ie,{}):(0,z.jsx)(ue,{}),color:t?`primary`:`default`,variant:t?`filled`:`outlined`,disabled:s,onClick:()=>b(e)},e)})}),(0,z.jsx)(c,{color:`textSecondary`,variant:`body2`,children:j.scope})]})}),(0,z.jsx)(O,{children:(0,z.jsxs)(w,{spacing:1,children:[(0,z.jsx)(f,{labelPlacement:`start`,sx:{justifyContent:`space-between`,mx:0},control:(0,z.jsx)(se,{checked:r,disabled:s,onChange:(e,t)=>i(t)}),label:j.includePhotos}),r?(0,z.jsx)(c,{color:`textSecondary`,variant:`body2`,children:j.photoSizeHint}):null]})}),(0,z.jsx)(x,{pending:s,pendingLabel:S.export,disabled:!C,onClick:E,variant:`contained`,fullWidth:!0,children:j.button}),a?(0,z.jsx)(c,{role:`status`,color:`textSecondary`,variant:`body2`,children:j.photoProgress(a.done,a.total)}):null,d?(0,z.jsx)(ee,{severity:`success`,children:j.success(d)}):null]}),(0,z.jsx)(y,{open:l!==null,onClose:D,title:j.failureTitle,description:l})]})}var z,B,be=t((()=>{z=a(),re(),E(),le(),s(),C(),d(),g(),p(),k(),T(),l(),_(),v(),A(),m(),b(),D(),ae(),B=e(i()),ye(),R.__docgenInfo={description:``,methods:[],displayName:`DataExportTemplate`,props:{exportAction:{required:!0,tsType:{name:`DataExportAction`},description:``}}}})),V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{N(),F(),be(),{userEvent:V,within:H}=__STORYBOOK_MODULE_TEST__,U=async()=>({data:P(),ledgerName:`家庭账本`}),W={title:`Templates/Settings/DataExportTemplate`,component:R,args:{exportAction:U}},G=async({canvasElement:e})=>{await V.click(H(e).getByRole(`button`,{name:`导出 Excel`}))},K={name:`默认（可下载示例）`},q={name:`导出照片开关`,play:async({canvasElement:e})=>{await V.click(H(e).getByRole(`switch`,{name:`导出照片`}))}},J={name:`正在准备照片`,args:{exportAction:async()=>({ledgerName:`家庭账本`,data:{...P(),photos:[{recordId:`normal`,sortOrder:0,fullUrl:`https://example.com/photo.jpg`}]}})},play:async({canvasElement:e})=>{let t=globalThis.fetch;globalThis.fetch=()=>new Promise(()=>{});try{let t=H(e);await V.click(t.getByRole(`switch`,{name:`导出照片`})),await V.click(t.getByRole(`button`,{name:`导出 Excel`})),await t.findByText(`正在准备照片 0/1`)}finally{globalThis.fetch=t}}},Y={name:`导出中`,args:{exportAction:()=>new Promise(()=>{})},play:G},X={name:`导出失败`,args:{exportAction:async()=>({error:M.exportFailed})},play:G},Z={name:`空账本（可下载表头）`,args:{exportAction:async()=>({data:ge(),ledgerName:`家庭账本`})}},Q={name:`已选日期及记录类型`,play:async({canvasElement:e})=>{let t=H(e);await V.click(t.getByRole(`button`,{name:/日期区间/})),await V.click(t.getByRole(`checkbox`,{name:`转账`}))}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  name: "默认（可下载示例）"
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "导出照片开关",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("switch", {
      name: "导出照片"
    }));
  }
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "正在准备照片",
  args: {
    exportAction: async () => ({
      ledgerName: "家庭账本",
      data: {
        ...createDataExportFixture(),
        photos: [{
          recordId: "normal",
          sortOrder: 0,
          fullUrl: "https://example.com/photo.jpg"
        }]
      }
    })
  },
  play: async ({
    canvasElement
  }) => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = () => new Promise<Response>(() => {});
    try {
      const canvas = within(canvasElement);
      await userEvent.click(canvas.getByRole("switch", {
        name: "导出照片"
      }));
      await userEvent.click(canvas.getByRole("button", {
        name: "导出 Excel"
      }));
      await canvas.findByText("正在准备照片 0/1");
    } finally {
      globalThis.fetch = originalFetch;
    }
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "导出中",
  args: {
    exportAction: () => new Promise(() => {})
  },
  play: startExport
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "导出失败",
  args: {
    exportAction: async () => ({
      error: dataExportErrorMessages.exportFailed
    })
  },
  play: startExport
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "空账本（可下载表头）",
  args: {
    exportAction: async () => ({
      data: createEmptyDataExport(),
      ledgerName: "家庭账本"
    })
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "已选日期及记录类型",
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: /日期区间/
    }));
    await userEvent.click(canvas.getByRole("checkbox", {
      name: "转账"
    }));
  }
}`,...Q.parameters?.docs?.source}}},$=[`Default`,`IncludePhotos`,`DownloadingPhotos`,`Exporting`,`Failed`,`Empty`,`SelectedRange`]}))();export{K as Default,J as DownloadingPhotos,Z as Empty,Y as Exporting,X as Failed,q as IncludePhotos,Q as SelectedRange,$ as __namedExportsOrder,W as default};