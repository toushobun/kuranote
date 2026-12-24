import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{a as r,r as i}from"./navigation-CkPdfyZ5.js";import{t as a}from"./jsx-runtime-Dwpk6tgA.js";import{n as o,t as s}from"./Box-B1nbfIRq.js";import{n as c,t as l}from"./Button-DjOcAAgO.js";import{n as u,t as d}from"./theme-BF045OK0.js";import{a as f,p as ee}from"./paths-D0XviWE9.js";import{d as p}from"./user-DBaVdPQN.js";import{n as m,t as h}from"./userThemeTokens-DIeDsZsX.js";import{i as g,r as te}from"./userThemeCssVariables-C_-sU0Ut.js";import{_,g as ne,i as v,o as re}from"./iframe-BYdu6DN1.js";import{n as y,t as b}from"./Stack-dP4jPzy-.js";import{o as ie,t as ae}from"./transactionMessages-DzzwzZ3s.js";import{n as oe,o as x,t as S}from"./transactionMessages-CQZTquhR.js";import{n as C,t as se}from"./EmptyState-BFEUdxhN.js";import{n as w,t as ce}from"./ConfirmDialogProvider-CTDp_UE0.js";import{n as le,t as T}from"./useClearQueryParam-Cg41RRBp.js";import{c as ue,i as de,n as fe,r as pe,s as E,t as me}from"./TransactionMonthList-Cp3cnfiL.js";import{n as he,t as D}from"./useBackgroundTask-DaVAE7UV.js";import{n as ge,t as _e}from"./PendingUploadBanner-C2dOb_su.js";import{i as ve,n as ye,r as be}from"./TransactionSaveQueueProvider-DpnPkno5.js";import{n as O,o as xe,s as Se,t as Ce}from"./ListBatchDeleteScope-C-lEJ5pc.js";import{n as we,t as Te}from"./ListSelectionHeader-BjMFtp_R.js";import{n as Ee,r as De,t as k}from"./transactions-DvaO2bDX.js";import{l as Oe,r as ke}from"./transactionFilterConfig-rzlkqOQ3.js";import{n as Ae,t as je}from"./transactionListUrl-sHCMC6-A.js";import{n as Me,t as Ne}from"./TransactionActiveFilterBar-B3iXDoPE.js";import{a as Pe,i as Fe,n as A,o as j,r as Ie,s as Le,t as Re}from"./TransactionFilterSheet-Cze7n0Rl.js";import{a as ze,c as Be,d as Ve,i as He,l as Ue,n as We,o as Ge,r as Ke,s as qe,t as Je,u as Ye}from"./useTransactionBatchDelete-BOAE2wy8.js";import{n as Xe,t as Ze}from"./TransactionsPageHeader-IQaeXD1d.js";function Qe(){let e=be()?.ledgerId??null,t=ve();return(0,$e.useMemo)(()=>E(t.filter(t=>t.ledgerId===e)),[t,e])}var $e,et=t((()=>{$e=e(n()),ue(),ye()}));function tt({filterOptions:e,initialFilters:t=k,returnTo:n,isLoading:r,loadFilteredGroupItemsAction:i,loadFilteredGroupsAction:a,loadGroupItemsAction:o,loadGroupViewAction:s,loadMoreGroupsAction:c,timeGroupView:l}){let[u,d]=(0,M.useState)(l),[f,ee]=(0,M.useState)(t),[p,m]=(0,M.useState)(l.groupBy),[h,g]=(0,M.useState)(t),[te,_]=(0,M.useState)(!1),[ne,v]=(0,M.useState)(!1),[re,y]=(0,M.useState)(null),[b,ie]=he(),[ae,oe]=(0,M.useState)(0),x=(0,M.useRef)(0),S=(0,M.useMemo)(()=>Le(f),[f]),C=Fe(f),se=u.groupBy!==`month`,w=C||se,[ce,le]=(0,M.useState)(l);ce!==l&&(le(l),w||d(l));let T=(0,M.useMemo)(()=>Ie(f,e,u.groupBy),[f,e,u.groupBy]),ue=(0,M.useMemo)(()=>b?Ie(h,e,p):T,[T,h,p,e,b]),de=r||b,fe=C&&u.groups.length===0;function pe(e,t){return i?i(u.groupBy,e,t,f):o?o(e,t):Promise.resolve({groups:[],nextOffset:null})}function E(e){return a?a(u.groupBy,e,f):c?c(e):Promise.resolve({groupBy:u.groupBy,groups:[],nextOffset:null})}function me(e,t,r={}){if(!s){nt({filters:t,groupBy:e,returnTo:n}),ee(t),g(t),m(e),d(t=>({...t,groupBy:e})),y(null),v(!1),r.onSettled?.();return}let i=x.current+1;x.current=i,y(null),ie(async()=>{try{let r=await s(e,t);if(x.current!==i)return;nt({filters:t,groupBy:e,returnTo:n}),d(r),ee(t),g(t),m(e),v(!1)}catch{if(x.current!==i)return;y(Oe.loadFailed)}finally{r.onSettled?.()}})}function D(e,t){_(!0),m(e),g(t),me(e,t,{onSettled:()=>_(!1)})}function ge(){D(`month`,k)}function _e(e){if(e===`groupBy`){D(`month`,f);return}D(u.groupBy,j(f,e))}async function ve(){if(s)try{d(await s(u.groupBy,f))}catch{}oe(e=>e+1)}function ye(){m(u.groupBy),g(f),y(null),v(!0)}function be(){y(null),v(!1)}function O(){y(null),m(`month`),g(k)}function xe(){_(!1),me(p,h)}return{activeFilterChips:T,appliedFilterKey:S,clearFilters:ge,closeFilterDialog:be,displayLoading:de,draftFilters:h,draftGroupBy:p,filterDialogErrorMessage:re,groupView:u,hasActiveDisplaySettings:w,hasActiveFilters:C,isClearingFilters:te,isFilterOpen:ne,isPending:b,loadGroupItems:pe,loadMoreGroups:E,loadingFilterChips:ue,onApplyDraftFilters:xe,onChangeDraftFilters:g,onChangeDraftGroupBy:m,openFilterDialog:ye,refreshView:ve,removeFilter:_e,resetDraftFilters:O,showFilterEmptyState:fe,viewVersion:ae}}function nt(e){globalThis.history.replaceState(null,``,Ae(e))}var M,rt=t((()=>{M=e(n()),D(),De(),je(),ke(),Pe()}));function it({deleteTransactionsAction:e,errorMessage:t,filterOptions:n=Ee,initialFilters:i,isLoading:a=!1,loadFilteredGroupItemsAction:s,loadFilteredGroupsAction:l,loadGroupItemsAction:u,loadGroupViewAction:f,loadMoreGroupsAction:p,returnTo:m,saveResult:h=null,timeGroupView:g}){let[te]=(0,at.useState)(h),[_,re]=(0,at.useState)(h!==null),b=r(),ie=le(`result`),ae=Qe(),{activeFilterChips:S,appliedFilterKey:C,clearFilters:w,closeFilterDialog:ce,displayLoading:T,draftFilters:ue,draftGroupBy:fe,filterDialogErrorMessage:pe,groupView:E,hasActiveDisplaySettings:he,isClearingFilters:D,isFilterOpen:ge,isPending:ve,loadGroupItems:ye,loadMoreGroups:be,loadingFilterChips:O,onApplyDraftFilters:Se,onChangeDraftFilters:we,onChangeDraftGroupBy:De,openFilterDialog:k,refreshView:ke,removeFilter:Ae,resetDraftFilters:je,showFilterEmptyState:Me,viewVersion:Pe}=tt({filterOptions:n,initialFilters:i,isLoading:a,loadFilteredGroupItemsAction:s,loadFilteredGroupsAction:l,loadGroupItemsAction:u,loadGroupViewAction:f,loadMoreGroupsAction:p,returnTo:m,timeGroupView:g}),Fe=de(E.groupBy),A=We({deleteAction:e,onDeleted(){let e=Fe.read();Fe.write({expandedGroupIds:e?.expandedGroupIds??(E.initialExpandedGroupId?[E.initialExpandedGroupId]:[]),scrollY:globalThis.scrollY}),ke()}}),{selection:j}=A;function Ie(){re(!1),ie()}function Le(){Ve(),b.push(ee.transactionsSearch)}let ze=x[te??`created`],He=T||D,Ue=A.enabled&&!He&&!t&&E.groups.length>0;return(0,N.jsx)(o,{"data-page-background":`transactions`,sx:qe,children:(0,N.jsxs)(y,{spacing:2.2,sx:Ge,children:[(0,N.jsx)(Ke,{children:j.active?(0,N.jsx)(Te,{selection:j,unit:oe.unit}):(0,N.jsx)(Ze,{hasActiveDisplaySettings:he,onFilter:k,onSearch:Le,onSelect:Ue?()=>j.enter():void 0,returnTo:m})}),He?(0,N.jsxs)(y,{spacing:1.3,children:[O.length>0?(0,N.jsx)(Ne,{chips:O,disabled:!0,onClear:w,onRemove:Ae}):null,(0,N.jsx)(Be,{})]}):t?(0,N.jsx)(se,{action:(0,N.jsx)(c,{onClick:()=>globalThis.location.reload(),sx:{"@media (hover: hover)":{"&:hover":{bgcolor:`var(--user-theme-field-card-selected-bg)`}},bgcolor:`var(--user-theme-action-bg)`,borderRadius:`${d.radius.full}px`,color:`var(--user-theme-action-text)`,fontWeight:900,px:2.4},variant:`contained`,children:`重新读取`}),description:t,title:`明细读取失败`}):(0,N.jsxs)(N.Fragment,{children:[(0,N.jsx)(_e,{}),S.length>0?(0,N.jsx)(Ne,{chips:S,onClear:w,onRemove:Ae}):null,Me?(0,N.jsx)(se,{title:Oe.noResults}):(0,N.jsx)(Ce,{batchDelete:A,children:(0,N.jsx)(me,{loadGroupItemsAction:ye,loadMoreGroupsAction:be,pendingOverlay:he?void 0:ae,timeGroupView:E},`${Pe}:${E.groupBy}:${C}:${E.groups.map(e=>e.id).join(`|`)}`)})]}),(0,N.jsx)(Re,{draftFilters:ue,draftGroupBy:fe,errorMessage:pe,filterOptions:n,isPending:ve,onApply:Se,onChangeFilters:we,onChangeGroupBy:De,onClose:ce,onReset:je,open:ge}),(0,N.jsx)(ne,{bottomOffset:v.feedbackBottomOffset,onClose:Ie,open:_,title:ze.title}),(0,N.jsx)(xe,{batchDelete:A,unit:oe.unit})]})})}var N,at,ot=t((()=>{N=a(),s(),l(),b(),i(),at=e(n()),f(),S(),C(),_(),Se(),we(),O(),re(),fe(),pe(),ge(),et(),T(),u(),Ye(),De(),Me(),A(),ke(),He(),Xe(),Ue(),ze(),Je(),rt(),it.__docgenInfo={description:``,methods:[],displayName:`TransactionsTemplate`,props:{deleteTransactionsAction:{required:!1,tsType:{name:`TransactionBatchVoidAction`},description:`多选后批量删除（#1327）。不传时不显示「选择」。`},errorMessage:{required:!0,tsType:{name:`union`,raw:`string | null`,elements:[{name:`string`},{name:`null`}]},description:``},filterOptions:{required:!1,tsType:{name:`TransactionFilterOptions`},description:``,defaultValue:{value:`emptyTransactionFilterOptions`,computed:!0}},initialFilters:{required:!1,tsType:{name:`TransactionFilters`},description:`网址里带的筛选（#1279）。`},isLoading:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`false`,computed:!1}},loadFilteredGroupItemsAction:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(
  groupBy: TransactionGroupBy,
  groupKey: string,
  offset: number,
  filters: TransactionFilters,
) => Promise<TransactionMonthPage>`,signature:{arguments:[{type:{name:`TransactionGroupBy`},name:`groupBy`},{type:{name:`string`},name:`groupKey`},{type:{name:`number`},name:`offset`},{type:{name:`TransactionFilters`},name:`filters`}],return:{name:`Promise`,elements:[{name:`TransactionMonthPage`}],raw:`Promise<TransactionMonthPage>`}}},description:``},loadFilteredGroupsAction:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(
  groupBy: TransactionGroupBy,
  offset: number,
  filters: TransactionFilters,
) => Promise<TransactionGroupPage>`,signature:{arguments:[{type:{name:`TransactionGroupBy`},name:`groupBy`},{type:{name:`number`},name:`offset`},{type:{name:`TransactionFilters`},name:`filters`}],return:{name:`Promise`,elements:[{name:`TransactionGroupPage`}],raw:`Promise<TransactionGroupPage>`}}},description:``},loadGroupItemsAction:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(
  groupKey: string,
  offset: number,
) => Promise<TransactionMonthPage>`,signature:{arguments:[{type:{name:`string`},name:`groupKey`},{type:{name:`number`},name:`offset`}],return:{name:`Promise`,elements:[{name:`TransactionMonthPage`}],raw:`Promise<TransactionMonthPage>`}}},description:``},loadGroupViewAction:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(
  groupBy: TransactionGroupBy,
  filters: TransactionFilters,
) => Promise<TransactionTimeGroupViewData>`,signature:{arguments:[{type:{name:`TransactionGroupBy`},name:`groupBy`},{type:{name:`TransactionFilters`},name:`filters`}],return:{name:`Promise`,elements:[{name:`TransactionTimeGroupViewData`}],raw:`Promise<TransactionTimeGroupViewData>`}}},description:``},loadMoreGroupsAction:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(offset: number) => Promise<TransactionGroupPage>`,signature:{arguments:[{type:{name:`number`},name:`offset`}],return:{name:`Promise`,elements:[{name:`TransactionGroupPage`}],raw:`Promise<TransactionGroupPage>`}}},description:``},returnTo:{required:!1,tsType:{name:`string`},description:`从统计页排行点进来时的返回目标（#1337）。`},saveResult:{required:!1,tsType:{name:`union`,raw:`TransactionSaveResult | null`,elements:[{name:`union`,raw:`"created" | "deleted" | "updated"`,elements:[{name:`literal`,value:`"created"`},{name:`literal`,value:`"deleted"`},{name:`literal`,value:`"updated"`}]},{name:`null`}]},description:``,defaultValue:{value:`null`,computed:!1}},timeGroupView:{required:!0,tsType:{name:`TransactionTimeGroupViewData`},description:``}}}}));function P({accountName:e=`三井住友银行`,amount:t,categoryItems:n,idSuffix:r,merchantName:i,note:a=null,recorderName:o=`我`,time:s,type:c=`expense`}){return{account_currency:`JPY`,account_name:e,amount:t,categoryItems:n,created_at:s,id:`00000000-0000-4000-8000-${r.padStart(12,`0`)}`,merchant_icon_url:null,merchant_name:i,note:a,recorder_name:o,transaction_at:s,type:c}}async function st(e){return e===xt?{groups:Ct,nextOffset:null}:{groups:H,nextOffset:null}}async function ct(){return{groupBy:`month`,groups:[],nextOffset:null}}function lt({balance:e,expense:t,income:n,key:r,label:i,transactionCount:a}){return{id:`month:${r}`,key:r,label:i,summary:{balance:e,currency:`JPY`,expense:t,income:n},transactionCount:a}}function ut(e){return new Date(e.getFullYear(),e.getMonth(),e.getDate())}function dt(e,t){let n=new Date(e);return n.setDate(n.getDate()+t),n}function ft(e,t){let n=new Date(e);return n.setMonth(n.getMonth()+t),n}function F(e,t,n){let r=new Date(e);return r.setHours(t,n,0,0),r.toISOString()}function pt(e){return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}`}function mt(e){return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}`}function ht(e){return`${e.getFullYear()}年${e.getMonth()+1}月`}function gt(e){return`${e.getDate()}日（${[`周日`,`周一`,`周二`,`周三`,`周四`,`周五`,`周六`][e.getDay()]}）`}function _t(e){return{...te(e),background:`var(--user-theme-tx-page-bg)`,border:`1px solid var(--user-theme-card-border)`,borderRadius:24,minWidth:360,overflow:`hidden`,padding:16}}var I,vt,L,yt,R,z,B,bt,xt,V,St,H,Ct,wt,Tt,Et,U,W,G,K,q,J,Y,X,Z,Q,$,Dt;t((()=>{I=a(),w(),g(),h(),ae(),ot(),{expect:vt,userEvent:L,within:yt}=__STORYBOOK_MODULE_TEST__,R=ut(new Date),z=dt(R,-1),B=ft(R,-1),bt=mt(R),xt=mt(B),V=lt({balance:`262090`,expense:`4240`,income:`266330`,key:bt,label:ht(R),transactionCount:3}),St=lt({balance:`-14270`,expense:`14270`,income:`0`,key:xt,label:ht(B),transactionCount:2}),H=[{date:pt(R),items:[P({amount:`1980`,categoryItems:[{amount:`680`,categoryName:`咖啡`,parentCategoryName:`饮食`,specialLabel:`待报销`,specialTone:`orange`},{amount:`980`,categoryName:`午餐`,parentCategoryName:`饮食`},{amount:`320`,categoryName:`绘本`,parentCategoryName:`玩耍`,specialLabel:`已报销`,specialTone:`teal`}],idSuffix:`941001`,merchantName:`松本清`,note:`买完发现又忘了带优惠券`,time:F(R,9,41)}),P({amount:`2260`,categoryItems:[{amount:`1360`,categoryName:`甜点`,parentCategoryName:`饮食`},{amount:`900`,categoryName:`纸巾`,parentCategoryName:`住房`}],idSuffix:`941002`,merchantName:`伊藤洋华堂`,recorderName:`妻`,time:F(R,14,15)}),P({accountName:`三井住友银行`,amount:`266330`,categoryItems:[{amount:`266330`,categoryName:`工资`,parentCategoryName:`收入`}],idSuffix:`941004`,merchantName:`测试公司`,recorderName:`我`,time:F(R,10,10),type:`income`})],label:gt(R),summary:{balance:`262090`,currency:`JPY`,expense:`4240`,income:`266330`}},{date:pt(z),items:[P({accountName:`现金`,amount:`0`,categoryItems:[{amount:`0`,categoryName:`积分抵扣`,parentCategoryName:`日常`}],idSuffix:`941003`,merchantName:null,time:F(z,9,20)})],label:gt(z),summary:{balance:`0`,currency:`JPY`,expense:`0`,income:`0`}}],Ct=[{date:pt(B),items:[P({amount:`6340`,categoryItems:[{amount:`4200`,categoryName:`玩具`,parentCategoryName:`玩耍`},{amount:`2140`,categoryName:`晚餐`,parentCategoryName:`饮食`}],idSuffix:`951001`,merchantName:`家附近商店`,recorderName:`我`,time:F(B,18,35)}),P({accountName:`现金 → 三井住友银行`,amount:`7930`,categoryItems:[],idSuffix:`951002`,merchantName:null,recorderName:`我`,time:F(B,20,15),type:`transfer`})],label:gt(B),summary:{balance:`-6340`,currency:`JPY`,expense:`6340`,income:`0`}}],wt={groupBy:`month`,groups:[V,St],initialDateGroupsByGroupId:{[V.id]:H},initialExpandedGroupId:V.id,initialNextItemOffsetByGroupId:{[V.id]:null},nextOffset:null},Tt={...wt,groups:[],initialDateGroupsByGroupId:{},initialExpandedGroupId:null,initialNextItemOffsetByGroupId:{}},Et={title:`Templates/Transactions/TransactionsTemplate`,component:it,decorators:[e=>(0,I.jsx)(ce,{children:(0,I.jsx)(e,{})})],args:{deleteTransactionsAction:async e=>({successKey:`story`,summary:{deletedCount:e.length,skipped:{accountArchived:0,forbidden:0,linked:0,notFound:0}}}),errorMessage:null,loadGroupItemsAction:st,loadMoreGroupsAction:ct,timeGroupView:wt}},U={name:`小票明细页：按月分组 / 默认展开最新月`},W={name:`多选：点「选择」后勾选两笔`,play:async({canvasElement:e})=>{let t=yt(e);await L.click(t.getByRole(`button`,{name:`选择`}));let n=await t.findAllByRole(`checkbox`);await L.click(n[0]),await L.click(n[2]),await vt(t.getByText(`已选 2 笔`)).toBeInTheDocument()}},G={name:`已筛选：条件标签可单独去掉`,args:{initialFilters:{dateFrom:`2026-12-01`,dateTo:`2026-12-31`,recordType:`expense`}}},K={name:`从统计页排行点进来：显示返回统计`,args:{initialFilters:{dateFrom:`2026-12-01`,dateTo:`2026-12-31`,merchantId:`00000000-0000-4000-8000-000000000201`,recordType:`expense`},returnTo:`/statistics?month=2026-12&ranking=merchant`}},q={name:`无流水`,args:{timeGroupView:Tt}},J={name:`加载中`,args:{isLoading:!0}},Y={name:`首屏加载失败`,args:{errorMessage:ie.initialLoadFailed}},X={name:`保存修改成功`,args:{saveResult:`updated`}},Z={name:`新增记账成功`,args:{saveResult:`created`}},Q={name:`删除记账成功`,args:{saveResult:`deleted`}},$={name:`六主题预览`,render:e=>(0,I.jsx)(`div`,{style:{display:`grid`,gap:24,gridTemplateColumns:`repeat(auto-fit, minmax(360px, 1fr))`},children:p.map(t=>(0,I.jsxs)(`section`,{style:_t(t),children:[(0,I.jsx)(`p`,{style:{color:`var(--user-theme-section-text)`,fontSize:13,fontWeight:900,margin:`0 0 12px`},children:m[t].name}),(0,I.jsx)(it,{...e})]},t))})},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "小票明细页：按月分组 / 默认展开最新月"
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  name: "多选：点「选择」后勾选两笔",
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "选择"
    }));
    const rows = await canvas.findAllByRole("checkbox");
    await userEvent.click(rows[0]);
    await userEvent.click(rows[2]);
    await expect(canvas.getByText("已选 2 笔")).toBeInTheDocument();
  }
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "已筛选：条件标签可单独去掉",
  args: {
    initialFilters: {
      dateFrom: "2026-12-01",
      dateTo: "2026-12-31",
      recordType: "expense"
    }
  }
}`,...G.parameters?.docs?.source}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  name: "从统计页排行点进来：显示返回统计",
  args: {
    initialFilters: {
      dateFrom: "2026-12-01",
      dateTo: "2026-12-31",
      merchantId: "00000000-0000-4000-8000-000000000201",
      recordType: "expense"
    },
    returnTo: "/statistics?month=2026-12&ranking=merchant"
  }
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "无流水",
  args: {
    timeGroupView: emptyTimeGroupView
  }
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "加载中",
  args: {
    isLoading: true
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "首屏加载失败",
  args: {
    errorMessage: transactionListPageErrorMessages.initialLoadFailed
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "保存修改成功",
  args: {
    saveResult: "updated"
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "新增记账成功",
  args: {
    saveResult: "created"
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "删除记账成功",
  args: {
    saveResult: "deleted"
  }
}`,...Q.parameters?.docs?.source}}},$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  name: "六主题预览",
  render: args => <div style={{
    display: "grid",
    gap: 24,
    gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))"
  }}>
      {userThemeKeys.map(themeKey => <section key={themeKey} style={createThemePreviewStyle(themeKey)}>
          <p style={{
        color: "var(--user-theme-section-text)",
        fontSize: 13,
        fontWeight: 900,
        margin: "0 0 12px"
      }}>
            {userThemeTokens[themeKey].name}
          </p>
          <TransactionsTemplate {...args} />
        </section>)}
    </div>
}`,...$.parameters?.docs?.source}}},Dt=[`Default`,`Selecting`,`Filtered`,`FromStatistics`,`Empty`,`Loading`,`WithError`,`SaveSuccess`,`CreateSuccess`,`DeleteSuccess`,`MultiTheme`]}))();export{Z as CreateSuccess,U as Default,Q as DeleteSuccess,q as Empty,G as Filtered,K as FromStatistics,J as Loading,$ as MultiTheme,X as SaveSuccess,W as Selecting,Y as WithError,Dt as __namedExportsOrder,Et as default};