import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Typography-uvHTT8D_.js";import{n as i,t as a}from"./Box-CW5QqM7g.js";import{n as o,t as s}from"./theme-C-owOh9L.js";import{a as c,u as l}from"./paths-BWKU7kCP.js";import{n as u,t as d}from"./Stack-CedAN9w3.js";import{c as f,v as ee}from"./transactions-GCpb-pha.js";import{n as p,t as m}from"./icons-DX3y4d2p.js";import{n as h,t as g}from"./SectionCard-C8Sffp_q.js";import{n as te,t as _}from"./MonthNavButton-NWFDBgal.js";import{n as v,t as y}from"./MissingExchangeRateNote-4D0N2IYe.js";import{n as b,r as x,t as S}from"./userThemeCardSx-vnoApgu-.js";import{n as C,t as w}from"./EmptyState-D4jVPG4n.js";import{n as T,t as E}from"./PageHeader-BIVCbulG.js";import{n as D,t as O}from"./statisticsMessages-Cz2VL-oP.js";var k,A=e((()=>{k=`分类排行按明细统计，与月度合计可能存在差异（同一笔内的抵扣）`}));function j({categoryExpenseRanking:e,ledgerName:t,merchantExpenseRanking:r,monthLabel:i,nextMonth:a,previousMonth:o,summary:s}){let c=r.length>0||e.length>0,d=Number(s.expense);return(0,I.jsxs)(u,{spacing:2,sx:L,children:[(0,I.jsx)(E,{title:D.title,subtitle:(0,I.jsxs)(u,{spacing:.5,children:[(0,I.jsxs)(`span`,{children:[`当前账本：`,t]}),(0,I.jsx)(n,{color:`textSecondary`,variant:`body2`,children:`按月份整理收支、分类和商家，让家庭账本一眼看清。`})]})}),(0,I.jsxs)(g,{sx:R,children:[(0,I.jsxs)(u,{direction:`row`,sx:{alignItems:`center`,justifyContent:`space-between`},children:[(0,I.jsx)(_,{href:l(o),children:`‹ 上个月`}),(0,I.jsxs)(u,{spacing:.2,sx:{alignItems:`center`,minWidth:0},children:[(0,I.jsx)(n,{component:`p`,sx:{fontWeight:900,lineHeight:1.2},variant:`h6`,children:i}),(0,I.jsx)(n,{color:`textSecondary`,variant:`caption`,children:`月度收支概览`})]}),(0,I.jsx)(_,{href:l(a),children:`下个月 ›`})]}),(0,I.jsxs)(u,{direction:{xs:`column`,sm:`row`},spacing:1.5,sx:{mt:2},children:[(0,I.jsx)(M,{amount:f(s.income,s.currency),label:`本月收入`,tone:`income`}),(0,I.jsx)(M,{amount:f(s.expense,s.currency),label:`本月支出`,tone:`expense`}),(0,I.jsx)(M,{amount:f(s.balance,s.currency),label:`本月净收支`,tone:`balance`})]}),(0,I.jsx)(y,{missingRateCount:s.missingRateCount,marginTop:1})]}),c?(0,I.jsxs)(u,{direction:{xs:`column`,md:`row`},spacing:2,children:[(0,I.jsx)(N,{currency:s.currency,emptyDescription:`这个月还没有分类支出记录。`,items:e,note:k,title:`分类支出汇总`,totalExpense:d}),(0,I.jsx)(N,{currency:s.currency,emptyDescription:`这个月还没有支出记录。`,items:r,title:`商家支出排行`,totalExpense:d})]}):(0,I.jsx)(w,{description:`这个月还没有可以统计的收入或支出。`,title:`暂无统计数据`})]})}function M({amount:e,label:t,tone:r}){return(0,I.jsxs)(u,{sx:z,children:[(0,I.jsx)(n,{color:`textSecondary`,sx:{fontSize:12,fontWeight:800},children:t}),(0,I.jsx)(n,{component:`p`,sx:{color:B[r],fontWeight:900,mt:.7,overflowWrap:`anywhere`},variant:`h6`,children:e})]})}function N({currency:e,emptyDescription:t,items:r,note:i,title:a,totalExpense:o}){return(0,I.jsxs)(g,{sx:V,children:[(0,I.jsxs)(u,{direction:`row`,sx:{alignItems:`center`,justifyContent:`space-between`},children:[(0,I.jsx)(n,{component:`h2`,variant:`h6`,sx:{fontWeight:900},children:a}),(0,I.jsxs)(n,{sx:H,variant:`caption`,children:[r.length,` 项`]})]}),i&&(0,I.jsx)(n,{color:`textSecondary`,variant:`body2`,sx:{mt:1},children:i}),r.length>0?(0,I.jsx)(u,{spacing:0,sx:{mt:1.5},children:r.map((t,n)=>(0,I.jsx)(ne,{currency:e,item:t,rank:n+1,totalExpense:o},t.id))}):(0,I.jsx)(n,{color:`textSecondary`,sx:{mt:2},children:t})]})}function ne({currency:e,item:t,rank:r,totalExpense:a}){let o=F(t.amount,a);return(0,I.jsxs)(u,{spacing:1,sx:U,children:[(0,I.jsxs)(u,{direction:`row`,spacing:1.2,sx:{alignItems:`flex-start`,justifyContent:`space-between`},children:[(0,I.jsxs)(u,{direction:`row`,spacing:1.1,sx:{minWidth:0},children:[(0,I.jsx)(i,{"aria-hidden":!0,sx:W,children:r}),(0,I.jsxs)(u,{spacing:.4,sx:{minWidth:0},children:[(0,I.jsx)(n,{noWrap:!0,sx:{fontWeight:800},children:t.iconName===void 0?t.name:(0,I.jsx)(p,{icon:t.iconName,children:t.name})}),(0,I.jsxs)(n,{color:`textSecondary`,variant:`body2`,children:[t.transactionCount,` 笔 · 占比 `,o,`%`]})]})]}),(0,I.jsx)(n,{sx:{flexShrink:0,fontWeight:900,textAlign:`right`},children:f(t.amount,e)})]}),(0,I.jsx)(P,{label:`${t.name}支出占比`,value:o})]})}function P({label:e,value:t}){return(0,I.jsx)(i,{"aria-label":e,"aria-valuemax":100,"aria-valuemin":0,"aria-valuenow":t,role:`progressbar`,sx:G,children:(0,I.jsx)(i,{sx:{backgroundColor:`var(--user-theme-budget-bar-1)`,borderRadius:`${s.radius.full}px`,height:`100%`,width:`${t}%`}})})}function F(e,t){let n=Number(e);return!Number.isFinite(n)||t<=0?0:Math.min(100,Math.round(n/t*100))}var I,L,R,z,B,V,H,U,W,G,K=e((()=>{I=t(),A(),a(),d(),r(),c(),O(),v(),te(),C(),h(),T(),o(),S(),ee(),m(),L={px:{xs:s.spacing.page.mobile,sm:s.spacing.page.desktop},py:{xs:s.spacing.page.mobile,sm:s.spacing.page.desktop}},R={borderRadius:`${s.radius.xl}px`,p:{xs:2,sm:2.5}},z={backgroundColor:`var(--user-theme-tx-summary-bg)`,...x,borderRadius:`${s.radius.lg}px`,flex:1,minWidth:0,p:1.5},B={balance:`var(--user-theme-balance-text)`,expense:`var(--user-theme-negative-amount)`,income:`var(--user-theme-income-amount)`},V={borderRadius:`${s.radius.xl}px`,flex:1,p:{xs:2,sm:2.5}},H={backgroundColor:`var(--user-theme-bottom-nav-active-bg)`,borderRadius:`${s.radius.full}px`,color:`var(--user-theme-action-text)`,fontWeight:800,px:1,py:.25},U={borderTop:b,py:1.5,"&:first-of-type":{borderTop:0,pt:0},"&:last-of-type":{pb:0}},W={alignItems:`center`,backgroundColor:`var(--user-theme-icon-badge-bg)`,borderRadius:`${s.radius.md}px`,color:`var(--user-theme-icon-badge-color)`,display:`inline-flex`,flexShrink:0,fontSize:12,fontWeight:900,height:26,justifyContent:`center`,mt:.1,width:26},G={backgroundColor:`var(--user-theme-bottom-nav-active-bg)`,borderRadius:`${s.radius.full}px`,height:8,overflow:`hidden`},j.__docgenInfo={description:``,methods:[],displayName:`StatisticsTemplate`}})),q,J,Y,X,Z,Q,$;e((()=>{K(),q={categoryExpenseRanking:[{amount:`2500`,id:`category-food`,name:`食费 / 外食`,transactionCount:2},{amount:`1200`,id:`category-daily`,name:`日用品`,transactionCount:1}],ledgerName:`家庭账本`,merchantExpenseRanking:[{amount:`3000`,id:`merchant-super`,name:`超市`,transactionCount:2},{amount:`700`,id:`merchant-cafe`,name:`咖啡店`,transactionCount:1}],month:`2026-06`,monthLabel:`2026年6月`,nextMonth:`2026-07`,previousMonth:`2026-05`,summary:{balance:`246700`,currency:`JPY`,expense:`3300`,income:`250000`}},J={title:`Templates/Statistics/StatisticsTemplate`,component:j,args:q},Y={name:`统计页面`},X={name:`含外币交易：部分缺少汇率`,args:{...q,summary:{...q.summary,missingRateCount:2}}},Z={args:{...q,categoryExpenseRanking:[],merchantExpenseRanking:[],summary:{balance:`0`,currency:`JPY`,expense:`0`,income:`0`}},name:`无统计数据`},Q={name:`同笔抵扣：商家按净支出、分类按明细`,args:{categoryExpenseRanking:[{id:`phone`,name:`数码产品`,amount:`8000`,transactionCount:1}],merchantExpenseRanking:[{id:`apple`,name:`苹果店`,amount:`4000`,transactionCount:1}],summary:{balance:`-4000`,currency:`JPY`,expense:`4000`,income:`0`}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "统计页面"
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "含外币交易：部分缺少汇率",
  args: {
    ...defaultArgs,
    summary: {
      ...defaultArgs.summary,
      missingRateCount: 2
    }
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  args: {
    ...defaultArgs,
    categoryExpenseRanking: [],
    merchantExpenseRanking: [],
    summary: {
      balance: "0",
      currency: "JPY",
      expense: "0",
      income: "0"
    }
  },
  name: "无统计数据"
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "同笔抵扣：商家按净支出、分类按明细",
  args: {
    categoryExpenseRanking: [{
      id: "phone",
      name: "数码产品",
      amount: "8000",
      transactionCount: 1
    }],
    merchantExpenseRanking: [{
      id: "apple",
      name: "苹果店",
      amount: "4000",
      transactionCount: 1
    }],
    summary: {
      balance: "-4000",
      currency: "JPY",
      expense: "4000",
      income: "0"
    }
  }
}`,...Q.parameters?.docs?.source}}},$=[`Default`,`ForeignCurrencyRateMissing`,`Empty`,`MixedRecord`]}))();export{Y as Default,Z as Empty,X as ForeignCurrencyRateMissing,Q as MixedRecord,$ as __namedExportsOrder,J as default};