const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./dataExportWorkbook-BEuEHQPO.js","./preload-helper-D2yxXLVK.js","./exceljs.min-CX-69ZIh.js","./dataImport-B5MEAoft.js","./schema-8MGXTJWa.js","./translate-CtkGp1Qg.js","./react-DAMDAfNa.js","./zod-Cxe4OHSC.js","./transactionAttachmentLimits-CU9akmh1.js","./translatedMessages-CUdhZ3F9.js","./sharedErrorMessages-ueSs-FPm.js","./formValidation-CKylcdjK.js","./transactionAmountInput-DQ1Yq6ll.js","./importLocalization-Dd45KQRV.js","./account-BQx2VtKg.js","./errors-m5fNE0Jd.js","./ledger-c9g-nuDL.js","./themeColorTokens-goTWEqoO.js","./merchants-DmCKYsBP.js","./transaction-pilL7Kkb.js","./user-C-KfQ7RU.js","./dataExport-DI8_jb1R.js","./appError-CzDbWkbV.js","./accounts-D0BeMq7o.js","./accounts-BCeiARDT.js","./ledgers-CDuiIIWl.js","./transactions-E49HH1fv.js","./dateTime-D4bH2MPn.js","./weekday-DEVM5pbd.js"])))=>i.map(i=>d[i]);
import{c as e,i as t,n,t as r}from"./preload-helper-D2yxXLVK.js";import{t as i}from"./react-DAMDAfNa.js";import{t as a}from"./jsx-runtime-Dwpk6tgA.js";import{i as o,r as s}from"./translate-CtkGp1Qg.js";import{t as c}from"./createSvgIcon-DPWZCypN.js";import{t as l}from"./createSvgIcon-CDlY0PNX.js";import{n as u,t as d}from"./ButtonBase-Df8i6FRU.js";import{n as f,t as p}from"./Typography-B-bBDio_.js";import{n as m,t as h}from"./TextField-BrizqpQ2.js";import{n as g,t as _}from"./FormControlLabel-BY4Z5hFa.js";import{n as v,t as y}from"./theme-BJOLmMwx.js";import{S as b,l as x}from"./paths-DKnFS9MW.js";import{B as S,C as ee,V as te,f as ne,g as C,w}from"./iframe-COhoZH1_.js";import{n as re,t as T}from"./Chip-LvEfR2UO.js";import{n as E,t as ie}from"./Stack-3DUK6jHs.js";import{n as ae,t as oe}from"./ChevronRightRounded-Bd1Cuv8P.js";import{i as se,n as ce}from"./actionHoverSx-B__4iP5P.js";import{n as le,t as D}from"./SectionCard-CjSMforM.js";import{n as ue,t as O}from"./CheckCircleRounded-DeOZJJvJ.js";import{n as de,t as fe}from"./Switch-Bbr7j6v0.js";import{n as pe,t as me}from"./SettingsPageLayout-Dfkd1qx2.js";import{i as k,n as he,r as ge,t as A}from"./dataExport-DI8_jb1R.js";import{n as _e,r as ve,t as ye}from"./saveFile-DG0hK1TM.js";function j(){let e={transactionAt:`2026-09-19T01:02:03.000Z`,recorderName:`历史记账人`,note:`=原样备注`,merchantId:`shop`};return{accounts:[{id:`cash`,name:`现金`,currency:`JPY`,type:`cash`,holder:{name:`小明`,displayColor:`sky`}},{id:`bank`,name:`存款`,currency:`JPY`,type:`bank`,holder:{name:`小红`,displayColor:`rose`}},{id:`none`,name:`公共账户`,currency:`CNY`,type:`other`,holder:null}],categories:[{id:`food`,name:`饮食`,parent_id:null,type:`expense`},{id:`lunch`,name:`午餐`,parent_id:`food`,type:`expense`},{id:`salary`,name:`工资`,parent_id:null,type:`income`}],merchants:[{id:`shop`,name:`商家展示名`,tagNames:[`餐饮`,`附近`]}],records:[{...e,id:`normal`,type:`normal`,items:[{categoryId:`lunch`,amount:`123.45`},{categoryId:`food`,amount:`50`},{categoryId:`salary`,amount:`10`}],payments:[{accountId:`cash`,amount:`163.45`}]},{...e,id:`transfer`,type:`transfer`,merchantId:null,items:[{accountId:`bank`,categoryId:null,amount:`300`,balanceDelta:`300`},{accountId:`cash`,categoryId:null,amount:`300`,balanceDelta:`-300`}]},{...e,id:`adjustment`,type:`balance_adjustment`,merchantId:null,items:[{accountId:`none`,categoryId:null,amount:`12.34`,balanceDelta:`-12.34`}]}]}}function M(){return{accounts:[],categories:[],merchants:[],records:[]}}var N=t((()=>{})),P,F,be=t((()=>{l(),P=a(),F=c((0,P.jsx)(`path`,{d:`M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8`}),`RadioButtonUncheckedRounded`)}));function xe(e,t=new Date){let n=e=>String(e).padStart(2,`0`),r=`${t.getFullYear()}${n(t.getMonth()+1)}${n(t.getDate())}`,i=`${n(t.getHours())}${n(t.getMinutes())}${n(t.getSeconds())}`;return`KuraNote-${e.replace(/[<>:"/\\|?*\u0000-\u001f]/g,`_`).replace(/[. ]+$/g,``)||o(`dataImportExport.dataExportPage.fallbackLedgerName`)}-${r}-${i}.xlsx`}var I=t((()=>{s()}));function Se(e){let t=(0,L.useRef)(!1),[n,i]=(0,L.useState)(!1),[a,o]=(0,L.useState)(null),[s,c]=(0,L.useState)(null),[l,u]=(0,L.useState)(``),[d,f]=(0,L.useState)(``),[p,m]=(0,L.useState)([`normal`,`transfer`,`balance_adjustment`]),h=!!(l&&d&&l>d),g=p.length>0&&!h;function _(e){m(t=>t.includes(e)?t.filter(t=>t!==e):[...t,e])}let[v,y]=(0,L.useState)(!1),[b,x]=(0,L.useState)(null);async function S(){if(!(t.current||!g)){t.current=!0,i(!0),o(null),c(null),x(null);try{let t=l?new Date(`${l}T00:00:00`):null,n=d?new Date(`${d}T00:00:00`):null;n&&n.setDate(n.getDate()+1);let i=await e({includePhotos:v,recordTypes:p,...t?{dateStart:t.toISOString()}:{},...n?{dateEnd:n.toISOString()}:{}});if(!i.data){o(i.error??k.exportFailed);return}let{buildDataExportWorkbook:a}=await r(async()=>{let{buildDataExportWorkbook:e}=await import(`./dataExportWorkbook-BEuEHQPO.js`);return{buildDataExportWorkbook:e}},__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28]),import.meta.url),s=v?await a(i.data,{onPhotoProgress:(e,t)=>{t>0&&x({done:e,total:t})}}):await a(i.data),u=xe(i.ledgerName);_e(new Blob([s],{type:ve}),u),c(u)}catch(e){o(e instanceof ge||e instanceof he?e.message:k.downloadFailed)}finally{t.current=!1,i(!1),x(null)}}}return{includePhotos:v,setIncludePhotos:y,photoProgress:b,isExporting:n,error:a,downloadedFile:s,startDate:l,setStartDate:u,endDate:d,setEndDate:f,recordTypes:p,toggleRecordType:_,canExport:g,invalidDateRange:h,handleExport:S,closeError:()=>o(null)}}var L,Ce=t((()=>{L=e(i()),I(),A(),ye(),n()}));function R({exportAction:e}){let[t,n]=(0,B.useState)(!1),{includePhotos:r,setIncludePhotos:i,photoProgress:a,isExporting:s,error:c,downloadedFile:l,startDate:d,setStartDate:p,endDate:h,setEndDate:_,recordTypes:v,toggleRecordType:x,canExport:S,invalidDateRange:C,handleExport:w,closeError:T}=Se(e);return(0,z.jsxs)(me,{back:{href:b.settingsData,label:o(`dataImportExport.dataTransferBack.backToEntry`)},title:o(`dataImportExport.dataExportPage.title`),children:[(0,z.jsxs)(E,{spacing:2.5,children:[(0,z.jsx)(D,{children:(0,z.jsxs)(E,{spacing:1.5,children:[(0,z.jsx)(f,{sx:{fontWeight:700},children:o(`dataImportExport.dataExportPage.scopeTitle`)}),(0,z.jsxs)(u,{"aria-expanded":t,disableRipple:!0,disabled:s,onClick:()=>n(e=>!e),sx:{...se,justifyContent:`space-between`,"&&":{mx:-y.spacing.card},px:y.spacing.card,width:`auto`,borderRadius:0,py:1,textAlign:`left`,gap:1},children:[(0,z.jsx)(f,{variant:`body2`,sx:{flexShrink:0},children:o(`dataImportExport.dataExportPage.dateRange`)}),(0,z.jsxs)(E,{direction:`row`,spacing:.5,sx:{alignItems:`center`,color:`text.secondary`},children:[(0,z.jsx)(f,{variant:`body2`,sx:{textAlign:`right`},children:d||h?o(`dataImportExport.dataExportPage.dateSummary`,{start:d||o(`dataImportExport.dataExportPage.unboundedDate`),end:h||o(`dataImportExport.dataExportPage.unboundedDate`)}):o(`dataImportExport.dataExportPage.allDates`)}),(0,z.jsx)(oe,{fontSize:`small`})]})]}),t?(0,z.jsxs)(E,{direction:`row`,spacing:1,children:[(0,z.jsx)(m,{fullWidth:!0,size:`small`,type:`date`,label:o(`dataImportExport.dataExportPage.startDate`),value:d,onChange:e=>p(e.target.value),disabled:s,slotProps:{inputLabel:{shrink:!0}}}),(0,z.jsx)(m,{fullWidth:!0,size:`small`,type:`date`,label:o(`dataImportExport.dataExportPage.endDate`),value:h,error:C,helperText:C?o(`dataImportExport.dataExportPage.invalidDateRange`):void 0,onChange:e=>_(e.target.value),disabled:s,slotProps:{inputLabel:{shrink:!0}}})]}):C?(0,z.jsx)(f,{variant:`caption`,color:`error`,children:o(`dataImportExport.dataExportPage.invalidDateRange`)}):null,(0,z.jsx)(f,{variant:`body2`,children:o(`dataImportExport.dataExportPage.recordTypesTitle`)}),(0,z.jsx)(E,{direction:`row`,useFlexGap:!0,spacing:.5,sx:{flexWrap:`wrap`},children:[`normal`,`transfer`,`balance_adjustment`].map(e=>{let t=v.includes(e);return(0,z.jsx)(re,{role:`checkbox`,"aria-checked":t,label:o(`dataImportExport.dataExportPage.recordTypes.${e}`),icon:t?(0,z.jsx)(O,{}):(0,z.jsx)(F,{}),color:t?`primary`:`default`,variant:t?`filled`:`outlined`,disabled:s,onClick:()=>x(e)},e)})})]})}),(0,z.jsx)(D,{children:(0,z.jsxs)(E,{spacing:1,children:[(0,z.jsx)(g,{labelPlacement:`start`,sx:{justifyContent:`space-between`,mx:0},control:(0,z.jsx)(de,{checked:r,disabled:s,onChange:(e,t)=>i(t)}),label:o(`dataImportExport.dataExportPage.includePhotos`)}),r?(0,z.jsx)(f,{color:`textSecondary`,variant:`body2`,children:o(`dataImportExport.dataExportPage.photoSizeHint`)}):null]})}),(0,z.jsx)(ee,{pending:s,pendingLabel:o(`actionPending.export`),disabled:!S,onClick:w,variant:`contained`,fullWidth:!0,children:o(`dataImportExport.dataExportPage.button`)}),a?(0,z.jsx)(f,{role:`status`,color:`textSecondary`,variant:`body2`,children:o(`dataImportExport.dataExportPage.photoProgress`,{done:String(a.done),total:String(a.total)})}):null,l?(0,z.jsx)(te,{severity:`success`,children:o(`dataImportExport.dataExportPage.success`,{fileName:l})}):null]}),(0,z.jsx)(ne,{open:c!==null,onClose:T,title:o(`dataImportExport.dataExportPage.failureTitle`),description:c})]})}var z,B,we=t((()=>{z=a(),ue(),ae(),be(),d(),T(),h(),S(),_(),fe(),ie(),p(),w(),s(),x(),C(),le(),ce(),v(),pe(),B=e(i()),Ce(),R.__docgenInfo={description:``,methods:[],displayName:`DataExportTemplate`,props:{exportAction:{required:!0,tsType:{name:`DataExportAction`},description:``}}}})),V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{A(),N(),we(),{userEvent:V,within:H}=__STORYBOOK_MODULE_TEST__,U=async()=>({data:j(),ledgerName:`家庭账本`}),W={title:`Templates/Settings/DataExportTemplate`,component:R,args:{exportAction:U}},G=async({canvasElement:e})=>{await V.click(H(e).getByRole(`button`,{name:`导出 Excel`}))},K={name:`默认（可下载示例）`},q={name:`导出照片开关`,play:async({canvasElement:e})=>{await V.click(H(e).getByRole(`switch`,{name:`导出照片`}))}},J={name:`正在准备照片`,args:{exportAction:async()=>({ledgerName:`家庭账本`,data:{...j(),photos:[{recordId:`normal`,sortOrder:0,fullUrl:`https://example.com/photo.jpg`}]}})},play:async({canvasElement:e})=>{let t=globalThis.fetch;globalThis.fetch=()=>new Promise(()=>{});try{let t=H(e);await V.click(t.getByRole(`switch`,{name:`导出照片`})),await V.click(t.getByRole(`button`,{name:`导出 Excel`})),await t.findByText(`正在准备照片 0/1`)}finally{globalThis.fetch=t}}},Y={name:`导出中`,args:{exportAction:()=>new Promise(()=>{})},play:G},X={name:`导出失败`,args:{exportAction:async()=>({error:k.exportFailed})},play:G},Z={name:`空账本（可下载表头）`,args:{exportAction:async()=>({data:M(),ledgerName:`家庭账本`})}},Q={name:`已选日期及记录类型`,play:async({canvasElement:e})=>{let t=H(e);await V.click(t.getByRole(`button`,{name:/日期区间/})),await V.click(t.getByRole(`checkbox`,{name:`转账`}))}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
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