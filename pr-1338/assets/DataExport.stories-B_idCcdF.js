const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./dataExportWorkbook-DOIsgzSe.js","./preload-helper-D2yxXLVK.js","./exceljs.min-CX-69ZIh.js","./dataImport-CdvL_HnR.js","./transaction-BH_6vBLm.js","./zod-ZJM6B-cJ.js","./transactionAttachmentLimits-CU9akmh1.js","./sharedErrorMessages-1yTvmKpx.js","./transactionAmountInput-DQ1Yq6ll.js","./dataImportExportMessages-CAA14G5m.js","./account-CULIP-gp.js","./errors-CpZkqAG7.js","./ledger-DcKhcD6_.js","./formValidation-CKylcdjK.js","./themeColorTokens-CToUvU_n.js","./merchants-CPtF6jHF.js","./merchantText-CWNrPoVN.js","./dataExport-DqIFsfq9.js","./appError-CzDbWkbV.js","./accounts-7KLuxfP9.js","./accounts-B73scsUN.js","./ledgers-Cx0cyEEj.js","./transactions-BnSgKKJh.js","./dateTime-D4bH2MPn.js"])))=>i.map(i=>d[i]);
import{c as e,i as t,n,t as r}from"./preload-helper-D2yxXLVK.js";import{t as i}from"./react-DAMDAfNa.js";import{t as a}from"./jsx-runtime-Dwpk6tgA.js";import{n as o,t as s}from"./ButtonBase-D2H1Mfi4.js";import{n as c,t as l}from"./Typography-DLH4-vzn.js";import{n as u,t as d}from"./TextField-BQpW-LAr.js";import{n as f,t as p}from"./FormControlLabel-CBD0LCj_.js";import{n as m,t as h}from"./theme-CfLZ1pjQ.js";import{a as g,l as _}from"./paths-D2VXd7oO.js";import{R as v,S as y,b,d as x,h as S,x as ee,y as C,z as te}from"./iframe-CQVXeLQA.js";import{n as ne,t as w}from"./Chip-BqlpwGby.js";import{n as T,t as E}from"./Stack-dP4jPzy-.js";import{n as D,t as re}from"./ChevronRightRounded-B67u9Edw.js";import{n as ie,t as O}from"./SectionCard-DvXkXu7b.js";import{n as ae,t as oe}from"./CheckCircleRounded-CHG-vxBk.js";import{n as se,r as ce}from"./actionHoverSx-C0BX0cku.js";import{n as le,t as ue}from"./SettingsPageLayout-DVOtd4dv.js";import{n as de,t as fe}from"./Switch-BDEmTH5k.js";import{d as pe,m as k,t as A}from"./dataImportExportMessages-CAA14G5m.js";import{n as me,t as he}from"./RadioButtonUncheckedRounded-DKcJRZTZ.js";import{i as j,n as ge,r as _e,t as M}from"./dataExport-DqIFsfq9.js";import{n as N,r as P,t as F}from"./saveFile-DG0hK1TM.js";function I(){let e={transactionAt:`2026-09-19T01:02:03.000Z`,recorderName:`历史记账人`,note:`=原样备注`,merchantId:`shop`};return{accounts:[{id:`cash`,name:`现金`,currency:`JPY`,type:`cash`,holder:{name:`小明`,displayColor:`sky`}},{id:`bank`,name:`存款`,currency:`JPY`,type:`bank`,holder:{name:`小红`,displayColor:`rose`}},{id:`none`,name:`公共账户`,currency:`CNY`,type:`other`,holder:null}],categories:[{id:`food`,name:`饮食`,parent_id:null,type:`expense`},{id:`lunch`,name:`午餐`,parent_id:`food`,type:`expense`},{id:`salary`,name:`工资`,parent_id:null,type:`income`}],merchants:[{id:`shop`,name:`商家展示名`,tagNames:[`餐饮`,`附近`]}],records:[{...e,id:`normal`,type:`normal`,items:[{categoryId:`lunch`,amount:`123.45`},{categoryId:`food`,amount:`50`},{categoryId:`salary`,amount:`10`}],payments:[{accountId:`cash`,amount:`163.45`}]},{...e,id:`transfer`,type:`transfer`,merchantId:null,items:[{accountId:`bank`,categoryId:null,amount:`300`,balanceDelta:`300`},{accountId:`cash`,categoryId:null,amount:`300`,balanceDelta:`-300`}]},{...e,id:`adjustment`,type:`balance_adjustment`,merchantId:null,items:[{accountId:`none`,categoryId:null,amount:`12.34`,balanceDelta:`-12.34`}]}]}}function ve(){return{accounts:[],categories:[],merchants:[],records:[]}}var ye=t((()=>{}));function be(e,t=new Date){let n=e=>String(e).padStart(2,`0`),r=`${t.getFullYear()}${n(t.getMonth()+1)}${n(t.getDate())}`,i=`${n(t.getHours())}${n(t.getMinutes())}${n(t.getSeconds())}`;return`KuraNote-${e.replace(/[<>:"/\\|?*\u0000-\u001f]/g,`_`).replace(/[. ]+$/g,``)||A.fallbackLedgerName}-${r}-${i}.xlsx`}var xe=t((()=>{k()}));function Se(e){let t=(0,L.useRef)(!1),[n,i]=(0,L.useState)(!1),[a,o]=(0,L.useState)(null),[s,c]=(0,L.useState)(null),[l,u]=(0,L.useState)(``),[d,f]=(0,L.useState)(``),[p,m]=(0,L.useState)([`normal`,`transfer`,`balance_adjustment`]),h=!!(l&&d&&l>d),g=p.length>0&&!h;function _(e){m(t=>t.includes(e)?t.filter(t=>t!==e):[...t,e])}let[v,y]=(0,L.useState)(!1),[b,x]=(0,L.useState)(null);async function S(){if(!(t.current||!g)){t.current=!0,i(!0),o(null),c(null),x(null);try{let t=l?new Date(`${l}T00:00:00`):null,n=d?new Date(`${d}T00:00:00`):null;n&&n.setDate(n.getDate()+1);let i=await e({includePhotos:v,recordTypes:p,...t?{dateStart:t.toISOString()}:{},...n?{dateEnd:n.toISOString()}:{}});if(!i.data){o(i.error??j.exportFailed);return}let{buildDataExportWorkbook:a}=await r(async()=>{let{buildDataExportWorkbook:e}=await import(`./dataExportWorkbook-DOIsgzSe.js`);return{buildDataExportWorkbook:e}},__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23]),import.meta.url),s=v?await a(i.data,{onPhotoProgress:(e,t)=>{t>0&&x({done:e,total:t})}}):await a(i.data),u=be(i.ledgerName);N(new Blob([s],{type:P}),u),c(u)}catch(e){o(e instanceof _e||e instanceof ge?e.message:j.downloadFailed)}finally{t.current=!1,i(!1),x(null)}}}return{includePhotos:v,setIncludePhotos:y,photoProgress:b,isExporting:n,error:a,downloadedFile:s,startDate:l,setStartDate:u,endDate:d,setEndDate:f,recordTypes:p,toggleRecordType:_,canExport:g,invalidDateRange:h,handleExport:S,closeError:()=>o(null)}}var L,Ce=t((()=>{L=e(i()),xe(),M(),F(),n()}));function R({exportAction:e}){let[t,n]=(0,B.useState)(!1),{includePhotos:r,setIncludePhotos:i,photoProgress:a,isExporting:s,error:l,downloadedFile:d,startDate:p,setStartDate:m,endDate:g,setEndDate:v,recordTypes:y,toggleRecordType:b,canExport:S,invalidDateRange:w,handleExport:E,closeError:D}=Se(e);return(0,z.jsxs)(ue,{back:{href:_.settingsData,label:pe.backToEntry},title:A.title,children:[(0,z.jsxs)(T,{spacing:2.5,children:[(0,z.jsx)(O,{children:(0,z.jsxs)(T,{spacing:1.5,children:[(0,z.jsx)(c,{sx:{fontWeight:700},children:A.scopeTitle}),(0,z.jsxs)(o,{"aria-expanded":t,disableRipple:!0,disabled:s,onClick:()=>n(e=>!e),sx:{...ce,justifyContent:`space-between`,"&&":{mx:-h.spacing.card},px:h.spacing.card,width:`auto`,borderRadius:0,py:1,textAlign:`left`,gap:1},children:[(0,z.jsx)(c,{variant:`body2`,sx:{flexShrink:0},children:A.dateRange}),(0,z.jsxs)(T,{direction:`row`,spacing:.5,sx:{alignItems:`center`,color:`text.secondary`},children:[(0,z.jsx)(c,{variant:`body2`,sx:{textAlign:`right`},children:A.dateSummary(p,g)}),(0,z.jsx)(re,{fontSize:`small`})]})]}),t?(0,z.jsxs)(T,{direction:`row`,spacing:1,children:[(0,z.jsx)(u,{fullWidth:!0,size:`small`,type:`date`,label:A.startDate,value:p,onChange:e=>m(e.target.value),disabled:s,slotProps:{inputLabel:{shrink:!0}}}),(0,z.jsx)(u,{fullWidth:!0,size:`small`,type:`date`,label:A.endDate,value:g,error:w,helperText:w?A.invalidDateRange:void 0,onChange:e=>v(e.target.value),disabled:s,slotProps:{inputLabel:{shrink:!0}}})]}):w?(0,z.jsx)(c,{variant:`caption`,color:`error`,children:A.invalidDateRange}):null,(0,z.jsx)(c,{variant:`body2`,children:A.recordTypesTitle}),(0,z.jsx)(T,{direction:`row`,useFlexGap:!0,spacing:.5,sx:{flexWrap:`wrap`},children:[`normal`,`transfer`,`balance_adjustment`].map(e=>{let t=y.includes(e);return(0,z.jsx)(ne,{role:`checkbox`,"aria-checked":t,label:A.recordTypes[e],icon:t?(0,z.jsx)(oe,{}):(0,z.jsx)(he,{}),color:t?`primary`:`default`,variant:t?`filled`:`outlined`,disabled:s,onClick:()=>b(e)},e)})})]})}),(0,z.jsx)(O,{children:(0,z.jsxs)(T,{spacing:1,children:[(0,z.jsx)(f,{labelPlacement:`start`,sx:{justifyContent:`space-between`,mx:0},control:(0,z.jsx)(de,{checked:r,disabled:s,onChange:(e,t)=>i(t)}),label:A.includePhotos}),r?(0,z.jsx)(c,{color:`textSecondary`,variant:`body2`,children:A.photoSizeHint}):null]})}),(0,z.jsx)(ee,{pending:s,pendingLabel:C.export,disabled:!S,onClick:E,variant:`contained`,fullWidth:!0,children:A.button}),a?(0,z.jsx)(c,{role:`status`,color:`textSecondary`,variant:`body2`,children:A.photoProgress(a.done,a.total)}):null,d?(0,z.jsx)(te,{severity:`success`,children:A.success(d)}):null]}),(0,z.jsx)(x,{open:l!==null,onClose:D,title:A.failureTitle,description:l})]})}var z,B,we=t((()=>{z=a(),ae(),D(),me(),s(),w(),d(),v(),p(),fe(),E(),l(),y(),b(),k(),g(),S(),ie(),se(),m(),le(),B=e(i()),Ce(),R.__docgenInfo={description:``,methods:[],displayName:`DataExportTemplate`,props:{exportAction:{required:!0,tsType:{name:`DataExportAction`},description:``}}}})),V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{M(),ye(),we(),{userEvent:V,within:H}=__STORYBOOK_MODULE_TEST__,U=async()=>({data:I(),ledgerName:`家庭账本`}),W={title:`Templates/Settings/DataExportTemplate`,component:R,args:{exportAction:U}},G=async({canvasElement:e})=>{await V.click(H(e).getByRole(`button`,{name:`导出 Excel`}))},K={name:`默认（可下载示例）`},q={name:`导出照片开关`,play:async({canvasElement:e})=>{await V.click(H(e).getByRole(`switch`,{name:`导出照片`}))}},J={name:`正在准备照片`,args:{exportAction:async()=>({ledgerName:`家庭账本`,data:{...I(),photos:[{recordId:`normal`,sortOrder:0,fullUrl:`https://example.com/photo.jpg`}]}})},play:async({canvasElement:e})=>{let t=globalThis.fetch;globalThis.fetch=()=>new Promise(()=>{});try{let t=H(e);await V.click(t.getByRole(`switch`,{name:`导出照片`})),await V.click(t.getByRole(`button`,{name:`导出 Excel`})),await t.findByText(`正在准备照片 0/1`)}finally{globalThis.fetch=t}}},Y={name:`导出中`,args:{exportAction:()=>new Promise(()=>{})},play:G},X={name:`导出失败`,args:{exportAction:async()=>({error:j.exportFailed})},play:G},Z={name:`空账本（可下载表头）`,args:{exportAction:async()=>({data:ve(),ledgerName:`家庭账本`})}},Q={name:`已选日期及记录类型`,play:async({canvasElement:e})=>{let t=H(e);await V.click(t.getByRole(`button`,{name:/日期区间/})),await V.click(t.getByRole(`checkbox`,{name:`转账`}))}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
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