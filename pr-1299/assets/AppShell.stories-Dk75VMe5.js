import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Box-CW5QqM7g.js";import{a as o,n as s}from"./zIndex-DvRAabsT.js";import{i as c,n as l}from"./userThemeCssVariables-DS2uZ8EU.js";import{_ as u,a as d,et as f,g as p,i as m,o as h,tt as g,v as _}from"./iframe-DFri46Hy.js";import{r as v,t as y}from"./DynamicMuiThemeProvider-DaLPCtqG.js";import{n as b,t as x}from"./Container-CE_w5jaY.js";import{n as S,t as C}from"./ConfirmDialogProvider-KIE9xq5h.js";import{n as w,t as T}from"./BottomNavigationBar-RX8yaCTq.js";import{n as E,t as D}from"./PickerColumnsProvider-ChEMg1UO.js";function O(){let e=g(),t=(0,k.useRef)(e),n=(0,k.useRef)(null);(0,k.useEffect)(()=>{function e(){n.current=window.location.pathname}return window.addEventListener(`popstate`,e),()=>window.removeEventListener(`popstate`,e)},[]),(0,k.useLayoutEffect)(()=>{if(t.current===e)return;t.current=e;let r=n.current===e;n.current=null,!r&&window.scrollTo({left:0,top:0,behavior:`instant`})},[e])}var k,A=t((()=>{f(),k=e(n())}));function j({canWriteTransactions:e=!0,children:t,themeKey:n,transactionColorScheme:r,merchantPickerColumns:i,categoryPickerColumns:a,updatePickerColumnsAction:o}){return(0,N.jsx)(p,{initialThemeKey:n,initialTransactionColorScheme:r,children:(0,N.jsx)(y,{children:(0,N.jsx)(C,{children:(0,N.jsx)(D,{initialMerchantColumns:i,initialCategoryColumns:a,updateAction:o,children:(0,N.jsx)(M,{canWriteTransactions:e,children:t})})})})})}function M({canWriteTransactions:e,children:t}){let{themeKey:n,transactionColorScheme:r}=_();O();let a=l(n,r);return(0,N.jsxs)(i,{sx:{minHeight:`100dvh`,overflowX:`hidden`,"@supports (overflow: clip)":{overflowX:`clip`},pb:m.shellPaddingBottom,position:`relative`,"&::before":{background:`radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)`,borderRadius:`50%`,content:`""`,height:260,opacity:.38,pointerEvents:`none`,position:`fixed`,right:-88,top:-92,width:260,zIndex:0},"&::after":{background:`radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)`,borderRadius:`50%`,bottom:96,content:`""`,height:220,left:-90,opacity:.25,pointerEvents:`none`,position:`fixed`,width:220,zIndex:0}},children:[(0,N.jsx)(`style`,{children:a}),(0,N.jsx)(b,{component:`main`,maxWidth:`md`,sx:{position:`relative`,py:4,zIndex:1,[`&:has([${d}])`]:{zIndex:s.dialog}},children:t}),(0,N.jsx)(T,{canWriteTransactions:e})]})}var N,P=t((()=>{N=r(),a(),x(),w(),h(),E(),S(),v(),u(),c(),o(),A(),j.__docgenInfo={description:``,methods:[],displayName:`AppShell`,props:{canWriteTransactions:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},children:{required:!0,tsType:{name:`ReactNode`},description:``},themeKey:{required:!0,tsType:{name:`UserThemeKey`},description:``},transactionColorScheme:{required:!0,tsType:{name:`TransactionColorScheme`},description:``},merchantPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},categoryPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},updatePickerColumnsAction:{required:!1,tsType:{name:`PickerColumnsAction`},description:``}}}})),F,I,L,R,z,B,V;t((()=>{F=r(),P(),I={title:`Templates/Protected/AppShell`,component:j,parameters:{nextjs:{appDirectory:!0,navigation:{pathname:`/dashboard`}}},args:{themeKey:`amberWarmth`,transactionColorScheme:`expense_green_income_red`,children:(0,F.jsx)(`div`,{style:{padding:16},children:`页面内容区域`})}},L={name:`应用外壳（仪表盘）`},R={name:`应用外壳（明细页）`,parameters:{nextjs:{navigation:{pathname:`/transactions`}}}},z={name:`应用外壳（设置页）`,parameters:{nextjs:{navigation:{pathname:`/settings`}}}},B={name:`应用外壳（用户已设置主题）`,args:{themeKey:`lavenderDream`},parameters:{userTheme:{initialThemeKey:`lavenderDream`}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（仪表盘）"
}`,...L.parameters?.docs?.source}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（明细页）",
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/transactions"
      }
    }
  }
}`,...R.parameters?.docs?.source}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "应用外壳（设置页）",
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/settings"
      }
    }
  }
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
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
}`,...B.parameters?.docs?.source}}},V=[`Default`,`TransactionsPage`,`SettingsPage`,`UserTheme`]}))();export{L as Default,z as SettingsPage,R as TransactionsPage,B as UserTheme,V as __namedExportsOrder,I as default};