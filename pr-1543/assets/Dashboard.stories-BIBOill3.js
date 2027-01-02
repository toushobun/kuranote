import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{i as n,r}from"./userThemeCssVariables-BpndTWkY.js";import{a as i,i as a,n as o,r as s}from"./dashboard-C0o9vAMN.js";import{a as c,c as l,d as u,r as d,u as f}from"./LedgerSetupAbandonButton-Dx_FkBqa.js";import{n as p,r as m}from"./Dashboard-BFYbap6V.js";function h(e,t=v,n=null,i=[]){return function(){return(0,_.jsx)(`div`,{"data-user-theme":e,style:r(e),children:(0,_.jsx)(p,{data:t,recurringReminders:i,deleteTransactionsAction:g,setupInProgress:n,setupWizardActions:n?d(x):C})})}}async function g(e){return{successKey:`story`,summary:{deletedCount:e.length,removedIds:e,skipped:{accountArchived:0,forbidden:0,linked:0,notFound:0}}}}var _,v,y,b,x,S,C,w,T,E,D,O,k,A,j,M,N,P,F,I,L,R,z,B,V,H;e((()=>{_=t(),i(),c(),u(),n(),m(),v=s(),y=s({recentTransactions:[o({id:`story-recent-1`}),o({amount:`580`,id:`story-recent-2`,merchant_name:`咖啡店`,note:null})]}),b=a(),x=f({name:`我们家`,step:3}),S={id:`00000000-0000-4000-8000-000000000001`,name:x.setup.name,step:x.setup.step},C=d(),w=[[`电费`,`東京電力`,null,`2026-12-27`],[`秋爽保险`,`保险`,3e3,`2026-12-28`],[`水费`,`東京都水道局`,null,`2026-12-29`]].map(([e,t,n,r],i)=>({amount:n,avatar:{iconUrl:null,kind:`merchant`,name:t,toneKey:t},currency:`JPY`,dueDate:r,entryId:`00000000-0000-4000-8000-00000000010${i}`,method:`merchant`,title:e})),T={title:`Templates/Dashboard/DashboardTemplate`,component:p,args:{data:v,setupWizardActions:C},decorators:l},E={name:`琥珀暖阳`,render:h(`amberWarmth`)},D={name:`近期记录 / 可左滑复制、删除`,render:h(`amberWarmth`,y)},O={name:`定期记账待记账`,render:h(`amberWarmth`,y,null,w)},k={name:`薰衣草梦境`,render:h(`lavenderDream`)},A={name:`翡翠晨露`,render:h(`emeraldMorning`)},j={name:`粉樱物语`,render:h(`sakuraStory`)},M={name:`深海星光`,render:h(`deepSeaStarlight`)},N={name:`烈焰赤红`,render:h(`flameRed`)},P={name:`无账本 / 琥珀暖阳`,render:h(`amberWarmth`,b)},F={name:`无账本 / 薰衣草梦境`,render:h(`lavenderDream`,b)},I={name:`无账本 / 翡翠晨露`,render:h(`emeraldMorning`,b)},L={name:`无账本 / 粉樱物语`,render:h(`sakuraStory`,b)},R={name:`无账本 / 深海星光`,render:h(`deepSeaStarlight`,b)},z={name:`无账本 / 烈焰赤红`,render:h(`flameRed`,b)},B={name:`继续创建 / 琥珀暖阳`,render:h(`amberWarmth`,b,S)},V={name:`继续创建 / 薰衣草梦境`,render:h(`lavenderDream`,b,S)},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  name: "琥珀暖阳",
  render: renderWithTheme("amberWarmth")
}`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "近期记录 / 可左滑复制、删除",
  render: renderWithTheme("amberWarmth", recentDashboardData)
}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: "定期记账待记账",
  render: renderWithTheme("amberWarmth", recentDashboardData, null, recurringReminders)
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "薰衣草梦境",
  render: renderWithTheme("lavenderDream")
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: "翡翠晨露",
  render: renderWithTheme("emeraldMorning")
}`,...A.parameters?.docs?.source}}},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  name: "粉樱物语",
  render: renderWithTheme("sakuraStory")
}`,...j.parameters?.docs?.source}}},M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  name: "深海星光",
  render: renderWithTheme("deepSeaStarlight")
}`,...M.parameters?.docs?.source}}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  name: "烈焰赤红",
  render: renderWithTheme("flameRed")
}`,...N.parameters?.docs?.source}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 琥珀暖阳",
  render: renderWithTheme("amberWarmth", noLedgerDashboardData)
}`,...P.parameters?.docs?.source}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 薰衣草梦境",
  render: renderWithTheme("lavenderDream", noLedgerDashboardData)
}`,...F.parameters?.docs?.source}}},I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 翡翠晨露",
  render: renderWithTheme("emeraldMorning", noLedgerDashboardData)
}`,...I.parameters?.docs?.source}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 粉樱物语",
  render: renderWithTheme("sakuraStory", noLedgerDashboardData)
}`,...L.parameters?.docs?.source}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 深海星光",
  render: renderWithTheme("deepSeaStarlight", noLedgerDashboardData)
}`,...R.parameters?.docs?.source}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  name: "无账本 / 烈焰赤红",
  render: renderWithTheme("flameRed", noLedgerDashboardData)
}`,...z.parameters?.docs?.source}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: "继续创建 / 琥珀暖阳",
  render: renderWithTheme("amberWarmth", noLedgerDashboardData, setupInProgress)
}`,...B.parameters?.docs?.source}}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "继续创建 / 薰衣草梦境",
  render: renderWithTheme("lavenderDream", noLedgerDashboardData, setupInProgress)
}`,...V.parameters?.docs?.source}}},H=[`Default`,`WithRecentTransactions`,`WithRecurringReminders`,`LavenderDream`,`EmeraldMorning`,`SakuraStory`,`DeepSeaStarlight`,`FlameRed`,`NoLedgerDefault`,`NoLedgerLavenderDream`,`NoLedgerEmeraldMorning`,`NoLedgerSakuraStory`,`NoLedgerDeepSeaStarlight`,`NoLedgerFlameRed`,`ContinueSetupDefault`,`ContinueSetupLavenderDream`]}))();export{B as ContinueSetupDefault,V as ContinueSetupLavenderDream,M as DeepSeaStarlight,E as Default,A as EmeraldMorning,N as FlameRed,k as LavenderDream,R as NoLedgerDeepSeaStarlight,P as NoLedgerDefault,I as NoLedgerEmeraldMorning,z as NoLedgerFlameRed,F as NoLedgerLavenderDream,L as NoLedgerSakuraStory,j as SakuraStory,D as WithRecentTransactions,O as WithRecurringReminders,H as __namedExportsOrder,T as default};