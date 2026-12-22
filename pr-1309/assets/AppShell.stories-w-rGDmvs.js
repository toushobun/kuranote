import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Box-CW5QqM7g.js";import{a as o,n as s}from"./zIndex-aZ-F6q2q.js";import{i as c,n as l}from"./userThemeCssVariables-DS2uZ8EU.js";import{_ as u,a as d,et as f,g as p,i as m,o as h,tt as g,v as _}from"./iframe-BRGpBojd.js";import{n as v,t as y}from"./embeddedPage-DCSRhD5s.js";import{r as b,t as x}from"./DynamicMuiThemeProvider-DmdjijJJ.js";import{n as S,t as C}from"./Container-CE_w5jaY.js";import{n as w,t as T}from"./ConfirmDialogProvider-TLaOgupP.js";import{n as E,t as D}from"./BottomNavigationBar-DRH517dZ.js";import{n as O,t as k}from"./PickerColumnsProvider-B4GGcPXJ.js";function A(){let e=g(),t=(0,j.useRef)(e),n=(0,j.useRef)(null);(0,j.useEffect)(()=>{function e(){n.current=window.location.pathname}return window.addEventListener(`popstate`,e),()=>window.removeEventListener(`popstate`,e)},[]),(0,j.useLayoutEffect)(()=>{if(t.current===e)return;t.current=e;let r=n.current===e;n.current=null,!r&&window.scrollTo({left:0,top:0,behavior:`instant`})},[e])}var j,M=t((()=>{f(),j=e(n())}));function N({canWriteTransactions:e=!0,children:t,themeKey:n,transactionColorScheme:r,merchantPickerColumns:i,categoryPickerColumns:a,updatePickerColumnsAction:o}){return(0,F.jsx)(p,{initialThemeKey:n,initialTransactionColorScheme:r,children:(0,F.jsx)(x,{children:(0,F.jsx)(T,{children:(0,F.jsx)(k,{initialMerchantColumns:i,initialCategoryColumns:a,updateAction:o,children:(0,F.jsx)(P,{canWriteTransactions:e,children:t})})})})})}function P({canWriteTransactions:e,children:t}){let{themeKey:n,transactionColorScheme:r}=_();A();let a=l(n,r);return(0,F.jsxs)(i,{sx:{minHeight:`100dvh`,overflowX:`hidden`,"@supports (overflow: clip)":{overflowX:`clip`},pb:m.shellPaddingBottom,position:`relative`,[`${y} &`]:{pb:0},"&::before":{background:`radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)`,borderRadius:`50%`,content:`""`,height:260,opacity:.38,pointerEvents:`none`,position:`fixed`,right:-88,top:-92,width:260,zIndex:0},"&::after":{background:`radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)`,borderRadius:`50%`,bottom:96,content:`""`,height:220,left:-90,opacity:.25,pointerEvents:`none`,position:`fixed`,width:220,zIndex:0}},children:[(0,F.jsx)(`style`,{children:a}),(0,F.jsx)(S,{component:`main`,maxWidth:`md`,sx:{position:`relative`,py:4,[`${y} &`]:{pt:0},zIndex:1,[`&:has([${d}])`]:{zIndex:s.dialog}},children:t}),(0,F.jsx)(D,{canWriteTransactions:e})]})}var F,I=t((()=>{F=r(),a(),C(),E(),h(),O(),w(),b(),u(),c(),o(),v(),M(),N.__docgenInfo={description:``,methods:[],displayName:`AppShell`,props:{canWriteTransactions:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},children:{required:!0,tsType:{name:`ReactNode`},description:``},themeKey:{required:!0,tsType:{name:`UserThemeKey`},description:``},transactionColorScheme:{required:!0,tsType:{name:`TransactionColorScheme`},description:``},merchantPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},categoryPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},updatePickerColumnsAction:{required:!1,tsType:{name:`PickerColumnsAction`},description:``}}}})),L,R,z,B,V,H,U;t((()=>{L=r(),I(),R={title:`Templates/Protected/AppShell`,component:N,parameters:{nextjs:{appDirectory:!0,navigation:{pathname:`/dashboard`}}},args:{themeKey:`amberWarmth`,transactionColorScheme:`expense_green_income_red`,children:(0,L.jsx)(`div`,{style:{padding:16},children:`页面内容区域`})}},z={name:`应用外壳（仪表盘）`},B={name:`应用外壳（明细页）`,parameters:{nextjs:{navigation:{pathname:`/transactions`}}}},V={name:`应用外壳（设置页）`,parameters:{nextjs:{navigation:{pathname:`/settings`}}}},H={name:`应用外壳（用户已设置主题）`,args:{themeKey:`lavenderDream`},parameters:{userTheme:{initialThemeKey:`lavenderDream`}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（仪表盘）"
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（明细页）",
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/transactions"
      }
    }
  }
}`,...B.parameters?.docs?.source}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（设置页）",
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/settings"
      }
    }
  }
}`,...V.parameters?.docs?.source}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（用户已设置主题）",
  args: {
    themeKey: "lavenderDream"
  },
  // 全局 decorator 的 UserThemeProvider 与 AppShell 内部主题保持一致，避免 <html> 被重置为默认主题。
  parameters: {
    userTheme: {
      initialThemeKey: "lavenderDream"
    }
  }
}`,...H.parameters?.docs?.source}}},U=[`Default`,`TransactionsPage`,`SettingsPage`,`UserTheme`]}))();export{z as Default,V as SettingsPage,B as TransactionsPage,H as UserTheme,U as __namedExportsOrder,R as default};