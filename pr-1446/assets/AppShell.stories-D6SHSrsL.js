import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{i as r,r as i}from"./navigation-CkPdfyZ5.js";import{t as a}from"./jsx-runtime-Dwpk6tgA.js";import{n as o,t as s}from"./Box-B1nbfIRq.js";import{a as c,n as l}from"./zIndex-wUN9XAEI.js";import{i as u,n as d}from"./userThemeCssVariables-C_-sU0Ut.js";import{i as f,t as p}from"./NavigationTransitionProvider-BlOm-uMo.js";import{a as m,b as h,i as g,o as _,x as v,y}from"./iframe-Cxwd3j9_.js";import{n as b,t as x}from"./embeddedPage-DCSRhD5s.js";import{r as S,t as C}from"./DynamicMuiThemeProvider-6TF5skip.js";import{n as w,t as T}from"./Container-BJ3c-tMg.js";import{n as E,t as D}from"./ConfirmDialogProvider-DL1G3o8Z.js";import{n as O,t as k}from"./BottomNavigationBar-Bz5Fr-0d.js";import{n as A,t as j}from"./PickerColumnsProvider-Bk3bgpIf.js";function M(){let e=r(),t=(0,N.useRef)(e),n=(0,N.useRef)(null);(0,N.useEffect)(()=>{function e(){n.current=window.location.pathname}return window.addEventListener(`popstate`,e),()=>window.removeEventListener(`popstate`,e)},[]),(0,N.useLayoutEffect)(()=>{if(t.current===e)return;t.current=e;let r=n.current===e;n.current=null,!r&&window.scrollTo({left:0,top:0,behavior:`instant`})},[e])}var N,P=t((()=>{i(),N=e(n())}));function F({canWriteTransactions:e=!0,children:t,themeKey:n,transactionColorScheme:r,merchantPickerColumns:i,categoryPickerColumns:a,accountPickerColumns:o,updatePickerColumnsAction:s}){return(0,L.jsx)(y,{initialThemeKey:n,initialTransactionColorScheme:r,children:(0,L.jsx)(C,{children:(0,L.jsx)(D,{children:(0,L.jsx)(j,{initialMerchantColumns:i,initialCategoryColumns:a,initialAccountColumns:o,updateAction:s,children:(0,L.jsx)(p,{children:(0,L.jsx)(I,{canWriteTransactions:e,children:t})})})})})})}function I({canWriteTransactions:e,children:t}){let{themeKey:n,transactionColorScheme:r}=v();M();let i=d(n,r);return(0,L.jsxs)(o,{sx:{minHeight:`100dvh`,pb:g.shellPaddingBottom,position:`relative`,[`${x} &`]:{pb:0},"&::before":{background:`radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)`,borderRadius:`50%`,content:`""`,height:260,opacity:.38,pointerEvents:`none`,position:`fixed`,right:-88,top:-92,width:260,zIndex:0},"&::after":{background:`radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)`,borderRadius:`50%`,bottom:96,content:`""`,height:220,left:-90,opacity:.25,pointerEvents:`none`,position:`fixed`,width:220,zIndex:0}},children:[(0,L.jsx)(`style`,{children:i}),(0,L.jsx)(w,{component:`main`,maxWidth:`md`,sx:{position:`relative`,py:4,[`${x} &`]:{pt:0},zIndex:1,[`&:has([${m}])`]:{zIndex:l.dialog}},children:t}),(0,L.jsx)(k,{canWriteTransactions:e})]})}var L,R=t((()=>{L=a(),s(),T(),O(),_(),f(),A(),E(),S(),h(),u(),c(),b(),P(),F.__docgenInfo={description:``,methods:[],displayName:`AppShell`,props:{canWriteTransactions:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},children:{required:!0,tsType:{name:`ReactNode`},description:``},themeKey:{required:!0,tsType:{name:`UserThemeKey`},description:``},transactionColorScheme:{required:!0,tsType:{name:`TransactionColorScheme`},description:``},merchantPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},categoryPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},accountPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},updatePickerColumnsAction:{required:!1,tsType:{name:`PickerColumnsAction`},description:``}}}})),z,B,V,H,U,W,G;t((()=>{z=a(),R(),B={title:`Templates/Protected/AppShell`,component:F,parameters:{nextjs:{appDirectory:!0,navigation:{pathname:`/dashboard`}}},args:{themeKey:`amberWarmth`,transactionColorScheme:`expense_green_income_red`,children:(0,z.jsx)(`div`,{style:{padding:16},children:`页面内容区域`})}},V={name:`应用外壳（仪表盘）`},H={name:`应用外壳（明细页）`,parameters:{nextjs:{navigation:{pathname:`/transactions`}}}},U={name:`应用外壳（设置页）`,parameters:{nextjs:{navigation:{pathname:`/settings`}}}},W={name:`应用外壳（用户已设置主题）`,args:{themeKey:`lavenderDream`},parameters:{userTheme:{initialThemeKey:`lavenderDream`}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（仪表盘）"
}`,...V.parameters?.docs?.source}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（明细页）",
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/transactions"
      }
    }
  }
}`,...H.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（设置页）",
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/settings"
      }
    }
  }
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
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
}`,...W.parameters?.docs?.source}}},G=[`Default`,`TransactionsPage`,`SettingsPage`,`UserTheme`]}))();export{V as Default,U as SettingsPage,H as TransactionsPage,W as UserTheme,G as __namedExportsOrder,B as default};