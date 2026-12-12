import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,r as a}from"./userThemeCssVariables-thsQot0l.js";import{i as o,n as s}from"./zIndex-CvfrNIz6.js";import{R as c,S as l,a as u,b as d,i as f,o as p,ot as m,st as h,x as g,z as _}from"./iframe-765k8Xjd.js";import{r as v,t as y}from"./DynamicMuiThemeProvider-BmCa5eee.js";import{n as b,t as x}from"./ConfirmDialogProvider-CyvE_cr9.js";import{n as S,t as C}from"./Container-V9TisGaw.js";import{n as w,t as T}from"./BottomNavigationBar-BhDSmSbf.js";import{n as E,t as D}from"./PickerColumnsProvider-BAc8fjZb.js";function O(){let e=h(),t=(0,k.useRef)(e),n=(0,k.useRef)(null);(0,k.useEffect)(()=>{function e(){n.current=window.location.pathname}return window.addEventListener(`popstate`,e),()=>window.removeEventListener(`popstate`,e)},[]),(0,k.useLayoutEffect)(()=>{if(t.current===e)return;t.current=e;let r=n.current===e;n.current=null,!r&&window.scrollTo({left:0,top:0,behavior:`instant`})},[e])}var k,A=t((()=>{m(),k=e(n())}));function j({canWriteTransactions:e=!0,children:t,themeKey:n,transactionColorScheme:r,merchantPickerColumns:i,categoryPickerColumns:a,updatePickerColumnsAction:o}){return(0,N.jsx)(d,{initialThemeKey:n,initialTransactionColorScheme:r,children:(0,N.jsx)(y,{children:(0,N.jsx)(x,{children:(0,N.jsx)(D,{initialMerchantColumns:i,initialCategoryColumns:a,updateAction:o,children:(0,N.jsx)(M,{canWriteTransactions:e,children:t})})})})})}function M({canWriteTransactions:e,children:t}){let{themeKey:n,transactionColorScheme:r}=l();return O(),(0,N.jsxs)(_,{style:i(n,r),sx:{background:`var(--user-theme-page-bg)`,minHeight:`100dvh`,overflowX:`hidden`,pb:f.shellPaddingBottom,position:`relative`,"&::before":{background:`radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)`,borderRadius:`50%`,content:`""`,height:260,opacity:.38,pointerEvents:`none`,position:`fixed`,right:-88,top:-92,width:260,zIndex:0},"&::after":{background:`radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)`,borderRadius:`50%`,bottom:96,content:`""`,height:220,left:-90,opacity:.25,pointerEvents:`none`,position:`fixed`,width:220,zIndex:0}},children:[(0,N.jsx)(S,{component:`main`,maxWidth:`md`,sx:{position:`relative`,py:4,zIndex:1,[`&:has([${u}])`]:{zIndex:s.dialog}},children:t}),(0,N.jsx)(T,{canWriteTransactions:e})]})}var N,P=t((()=>{N=r(),c(),C(),w(),p(),E(),b(),v(),g(),a(),o(),A(),j.__docgenInfo={description:``,methods:[],displayName:`AppShell`,props:{canWriteTransactions:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},children:{required:!0,tsType:{name:`ReactNode`},description:``},themeKey:{required:!0,tsType:{name:`UserThemeKey`},description:``},transactionColorScheme:{required:!0,tsType:{name:`TransactionColorScheme`},description:``},merchantPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},categoryPickerColumns:{required:!1,tsType:{name:`PickerColumns`},description:``},updatePickerColumnsAction:{required:!1,tsType:{name:`PickerColumnsAction`},description:``}}}})),F,I,L,R,z,B,V;t((()=>{F=r(),P(),I={title:`Templates/Protected/AppShell`,component:j,parameters:{nextjs:{appDirectory:!0,navigation:{pathname:`/dashboard`}}},args:{themeKey:`amberWarmth`,transactionColorScheme:`expense_green_income_red`,children:(0,F.jsx)(`div`,{style:{padding:16},children:`页面内容区域`})}},L={name:`应用外壳（仪表盘）`},R={name:`应用外壳（明细页）`,parameters:{nextjs:{navigation:{pathname:`/transactions`}}}},z={name:`应用外壳（设置页）`,parameters:{nextjs:{navigation:{pathname:`/settings`}}}},B={name:`应用外壳（用户已设置主题）`,args:{themeKey:`lavenderDream`},parameters:{userTheme:{initialThemeKey:`lavenderDream`}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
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