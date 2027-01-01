import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{i as n,r}from"./userThemeCssVariables-DL-Px-D4.js";import{a as i,i as a,n as o,r as s}from"./dashboard-C0o9vAMN.js";import{a as c,c as l,d as u,r as d,u as f}from"./LedgerSetupAbandonButton-R_swWmri.js";import{n as p,r as m}from"./Dashboard-BTOVTb_l.js";function h(e,t=v,n=null){return function(){return(0,_.jsx)(`div`,{"data-user-theme":e,style:r(e),children:(0,_.jsx)(p,{data:t,deleteTransactionsAction:g,setupInProgress:n,setupWizardActions:n?d(x):C})})}}async function g(e){return{successKey:`story`,summary:{deletedCount:e.length,removedIds:e,skipped:{accountArchived:0,forbidden:0,linked:0,notFound:0}}}}var _,v,y,b,x,S,C,w,T,E,D,O,k,A,j,M,N,P,F,I,L,R,z,B;e((()=>{_=t(),i(),c(),u(),n(),m(),v=s(),y=s({recentTransactions:[o({id:`story-recent-1`}),o({amount:`580`,id:`story-recent-2`,merchant_name:`咖啡店`,note:null})]}),b=a(),x=f({name:`我们家`,step:3}),S={id:`00000000-0000-4000-8000-000000000001`,name:x.setup.name,step:x.setup.step},C=d(),w={title:`Templates/Dashboard/DashboardTemplate`,component:p,args:{data:v,setupWizardActions:C},decorators:l},T={name:`琥珀暖阳`,render:h(`amberWarmth`)},E={name:`近期记录 / 可左滑复制、删除`,render:h(`amberWarmth`,y)},D={name:`薰衣草梦境`,render:h(`lavenderDream`)},O={name:`翡翠晨露`,render:h(`emeraldMorning`)},k={name:`粉樱物语`,render:h(`sakuraStory`)},A={name:`深海星光`,render:h(`deepSeaStarlight`)},j={name:`烈焰赤红`,render:h(`flameRed`)},M={name:`无账本 / 琥珀暖阳`,render:h(`amberWarmth`,b)},N={name:`无账本 / 薰衣草梦境`,render:h(`lavenderDream`,b)},P={name:`无账本 / 翡翠晨露`,render:h(`emeraldMorning`,b)},F={name:`无账本 / 粉樱物语`,render:h(`sakuraStory`,b)},I={name:`无账本 / 深海星光`,render:h(`deepSeaStarlight`,b)},L={name:`无账本 / 烈焰赤红`,render:h(`flameRed`,b)},R={name:`继续创建 / 琥珀暖阳`,render:h(`amberWarmth`,b,S)},z={name:`继续创建 / 薰衣草梦境`,render:h(`lavenderDream`,b,S)},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  name: "琥珀暖阳",
  render: renderWithTheme("amberWarmth")
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  name: "近期记录 / 可左滑复制、删除",
  render: renderWithTheme("amberWarmth", recentDashboardData)
}`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "薰衣草梦境",
  render: renderWithTheme("lavenderDream")
}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: "翡翠晨露",
  render: renderWithTheme("emeraldMorning")
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "粉樱物语",
  render: renderWithTheme("sakuraStory")
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: "深海星光",
  render: renderWithTheme("deepSeaStarlight")
}`,...A.parameters?.docs?.source}}},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  name: "烈焰赤红",
  render: renderWithTheme("flameRed")
}`,...j.parameters?.docs?.source}}},M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 琥珀暖阳",
  render: renderWithTheme("amberWarmth", noLedgerDashboardData)
}`,...M.parameters?.docs?.source}}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 薰衣草梦境",
  render: renderWithTheme("lavenderDream", noLedgerDashboardData)
}`,...N.parameters?.docs?.source}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 翡翠晨露",
  render: renderWithTheme("emeraldMorning", noLedgerDashboardData)
}`,...P.parameters?.docs?.source}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 粉樱物语",
  render: renderWithTheme("sakuraStory", noLedgerDashboardData)
}`,...F.parameters?.docs?.source}}},I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 深海星光",
  render: renderWithTheme("deepSeaStarlight", noLedgerDashboardData)
}`,...I.parameters?.docs?.source}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 烈焰赤红",
  render: renderWithTheme("flameRed", noLedgerDashboardData)
}`,...L.parameters?.docs?.source}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "继续创建 / 琥珀暖阳",
  render: renderWithTheme("amberWarmth", noLedgerDashboardData, setupInProgress)
}`,...R.parameters?.docs?.source}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "继续创建 / 薰衣草梦境",
  render: renderWithTheme("lavenderDream", noLedgerDashboardData, setupInProgress)
}`,...z.parameters?.docs?.source}}},B=[`Default`,`WithRecentTransactions`,`LavenderDream`,`EmeraldMorning`,`SakuraStory`,`DeepSeaStarlight`,`FlameRed`,`NoLedgerDefault`,`NoLedgerLavenderDream`,`NoLedgerEmeraldMorning`,`NoLedgerSakuraStory`,`NoLedgerDeepSeaStarlight`,`NoLedgerFlameRed`,`ContinueSetupDefault`,`ContinueSetupLavenderDream`]}))();export{R as ContinueSetupDefault,z as ContinueSetupLavenderDream,A as DeepSeaStarlight,T as Default,O as EmeraldMorning,j as FlameRed,D as LavenderDream,I as NoLedgerDeepSeaStarlight,M as NoLedgerDefault,P as NoLedgerEmeraldMorning,L as NoLedgerFlameRed,N as NoLedgerLavenderDream,F as NoLedgerSakuraStory,k as SakuraStory,E as WithRecentTransactions,B as __namedExportsOrder,w as default};