import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{i as r,r as i}from"./navigation-CkPdfyZ5.js";import{t as a}from"./jsx-runtime-Dwpk6tgA.js";import{n as o,t as s}from"./Box-B1nbfIRq.js";import{a as c,n as l}from"./zIndex-wUN9XAEI.js";import{i as u,n as d}from"./userThemeCssVariables-C_-sU0Ut.js";import{c as f,i as p,t as m}from"./NavigationTransitionProvider-DcCCelHU.js";import{a as h,b as g,i as _,o as v,x as y,y as b}from"./iframe-B9nO4l8X.js";import{n as x,t as S}from"./embeddedPage-DCSRhD5s.js";import{r as C,t as w}from"./DynamicMuiThemeProvider-BCH-LzzZ.js";import{n as T,t as E}from"./Container-BJ3c-tMg.js";import{n as D,t as O}from"./ConfirmDialogProvider-DzFN44DH.js";import{n as k,t as A}from"./BottomNavigationBar-CYM2QnQ2.js";import{n as j,t as M}from"./PickerColumnsProvider-IIfA6eq0.js";function N(){let e=r(),t=(0,P.useRef)(e),n=(0,P.useRef)(null);(0,P.useEffect)(()=>{function e(){n.current=window.location.pathname}return window.addEventListener(`popstate`,e),()=>window.removeEventListener(`popstate`,e)},[]),(0,P.useLayoutEffect)(()=>{if(t.current===e)return;t.current=e;let r=n.current===e;n.current=null,!r&&window.scrollTo({left:0,top:0,behavior:`instant`})},[e])}var P,F=t((()=>{i(),P=e(n())}));function I({canWriteTransactions:e=!0,children:t,themeKey:n,transactionColorScheme:r,merchantPickerColumns:i,categoryPickerColumns:a,accountPickerColumns:o,updatePickerColumnsAction:s}){return(0,R.jsx)(b,{initialThemeKey:n,initialTransactionColorScheme:r,children:(0,R.jsx)(w,{children:(0,R.jsx)(O,{children:(0,R.jsx)(M,{initialMerchantColumns:i,initialCategoryColumns:a,initialAccountColumns:o,updateAction:s,children:(0,R.jsx)(m,{children:(0,R.jsx)(L,{canWriteTransactions:e,children:t})})})})})})}function L({canWriteTransactions:e,children:t}){let{themeKey:n,transactionColorScheme:r}=y();N();let i=d(n,r);return(0,R.jsxs)(o,{[f]:!0,sx:{minHeight:`100dvh`,pb:_.shellPaddingBottom,position:`relative`,[`${S} &`]:{pb:0},"&::before":{background:`radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)`,borderRadius:`50%`,content:`""`,height:260,opacity:.38,pointerEvents:`none`,position:`fixed`,right:-88,top:-92,width:260,zIndex:0},"&::after":{background:`radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)`,borderRadius:`50%`,bottom:96,content:`""`,height:220,left:-90,opacity:.25,pointerEvents:`none`,position:`fixed`,width:220,zIndex:0}},children:[(0,R.jsx)(`style`,{children:i}),(0,R.jsx)(T,{component:`main`,maxWidth:`md`,sx:{position:`relative`,py:4,[`${S} &`]:{pt:0},zIndex:1,[`&:has([${h}])`]:{zIndex:l.dialog}},children:t}),(0,R.jsx)(A,{canWriteTransactions:e})]})}var R,z=t((()=>{R=a(),s(),E(),k(),v(),p(),j(),D(),C(),g(),u(),c(),x(),F(),I.__docgenInfo={description:``,methods:[],displayName:`AppShell`,props:{canWriteTransactions:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},children:{required:!0,tsType:{name:`ReactNode`},description:``},themeKey:{required:!0,tsType:{name:`UserThemeKey`},description:``},transactionColorScheme:{required:!0,tsType:{name:`TransactionColorScheme`},description:``},merchantPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},categoryPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},accountPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},updatePickerColumnsAction:{required:!1,tsType:{name:`PickerColumnsAction`},description:``}}}})),B,V,H,U,W,G,K;t((()=>{B=a(),z(),V={title:`Templates/Protected/AppShell`,component:I,parameters:{nextjs:{appDirectory:!0,navigation:{pathname:`/dashboard`}}},args:{themeKey:`amberWarmth`,transactionColorScheme:`expense_green_income_red`,children:(0,B.jsx)(`div`,{style:{padding:16},children:`页面内容区域`})}},H={name:`应用外壳（仪表盘）`},U={name:`应用外壳（明细页）`,parameters:{nextjs:{navigation:{pathname:`/transactions`}}}},W={name:`应用外壳（设置页）`,parameters:{nextjs:{navigation:{pathname:`/settings`}}}},G={name:`应用外壳（用户已设置主题）`,args:{themeKey:`lavenderDream`},parameters:{userTheme:{initialThemeKey:`lavenderDream`}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（仪表盘）"
}`,...H.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（明细页）",
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/transactions"
      }
    }
  }
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（设置页）",
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/settings"
      }
    }
  }
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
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
}`,...G.parameters?.docs?.source}}},K=[`Default`,`TransactionsPage`,`SettingsPage`,`UserTheme`]}))();export{H as Default,W as SettingsPage,U as TransactionsPage,G as UserTheme,K as __namedExportsOrder,V as default};