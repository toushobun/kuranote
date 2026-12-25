import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-TqkYC-e7.js";import{a as o,p as s}from"./paths-D0XviWE9.js";import{n as c,t as l}from"./Chip-BrvpgzUu.js";import{n as u,t as d}from"./Stack-dP4jPzy-.js";import{i as f,t as p}from"./DataItemCard-B-IEbS9U.js";import{n as m,t as h}from"./Divider-CLVLvgRT.js";import{n as g,t as _}from"./DataItemCardList-Cgq_IKec.js";import{n as ee,t as v}from"./SettingsPageLayout-CqF3gKj8.js";import{n as y,r as te,t as ne}from"./ConfirmDialogProvider-DKgulJEt.js";import{n as b,t as x}from"./activityLogMessages-Cs3f18TJ.js";import{c as re,d as S,l as C,n as w,o as T,s as ie,t as ae,u as oe}from"./activityLogFixtures-COjRgF0S.js";import{a as E,c as D,d as O,f as se,i as ce,l as le,n as ue,o as de,p as fe,r as pe,s as k,t as A,u as j}from"./ActivityLogDetailDrawer-DWz1e1iR.js";import{n as M,t as N}from"./ActivityLogRow-BMvrDR-Y.js";import{n as P,t as F}from"./ActivityMemberFilter-DpSGP-rl.js";import{n as I,t as L}from"./LoadMoreOnVisible-CXZWKdcr.js";import{n as R,t as z}from"./useBackgroundTask-DaVAE7UV.js";function me(e,t){let n=new Set(e.activities.map(e=>e.id));return{activities:[...e.activities,...t.activities.filter(e=>!n.has(e.id))],members:{...e.members,...t.members},names:{accounts:{...e.names.accounts,...t.names.accounts},categories:{...e.names.categories,...t.names.categories},merchants:{...e.names.merchants,...t.names.merchants}},nextCursor:t.nextCursor}}function he({initialPage:e,loadPageAction:t,undoAction:n}){let r=te(),[i,a]=(0,B.useState)(e),[o,s]=(0,B.useState)({actorUserId:null,targetType:null}),[c,l]=(0,B.useState)(null),[u,d]=(0,B.useState)(null),[f,p]=R(),m=(0,B.useCallback)(async e=>{let n=await t({...e,before:null});if(n.page){let e=n.page;a(t=>({...e,members:{...t.members,...e.members}})),d(null)}else d(n.error??x.loadMoreFailed)},[t]),h=(0,B.useCallback)(e=>{let t={...o,...e};s(t),p(()=>m(t))},[o,m,p]),g=(0,B.useCallback)(()=>{let e=i.nextCursor;e&&p(async()=>{let n=await t({...o,before:e});if(n.page){let e=n.page;a(t=>me(t,e)),d(null)}else d(n.error??x.loadMoreFailed)})},[o,t,i.nextCursor,p]),_=(0,B.useCallback)(async e=>{let t=D(e);t.kind===`available`&&await r({action:async()=>{let t=await n(e.id);return t.result?(await m(o),null):t.error??x.loadMoreFailed},confirmLabel:e.targetCount>1?x.confirm.confirmCount(t.undoableCount):x.confirm.confirm,description:t.blockedCount>0?x.confirm.partial(t.blockedCount):pe(e)?x.confirm.balanceChanges:void 0,pendingLabel:x.confirm.pending,title:x.confirm.title(k(e))})&&l(null)},[r,o,m,n]);return{changeFilters:h,filters:o,closeDetail:()=>l(null),loadError:u,loadMore:g,loading:f,openDetail:l,page:i,selected:i.activities.find(e=>e.id===c)??null,undo:_}}var B,ge=t((()=>{B=e(n()),b(),z(),y(),O()}));function V({onChange:e,value:t}){return(0,U.jsx)(u,{direction:`row`,spacing:.75,sx:{overflowX:`auto`,pb:.25,scrollbarWidth:`none`},children:G.map(n=>(0,U.jsx)(c,{color:n===t?`primary`:`default`,label:n?x.targetLabels[n]:x.allTypes,onClick:()=>{n!==t&&e?.(n)},variant:n===t?`filled`:`outlined`},n??`all`))})}function H({canUndo:e,initialPage:t,loadPageAction:n,now:r,undoAction:a}){let o=he({initialPage:t,loadPageAction:n,undoAction:a}),{page:c}=o,l=j(c.activities,r),d=Object.values(c.members),{actorUserId:f,targetType:h}=o.filters,g=(0,U.jsx)(V,{onChange:e=>o.changeFilters({targetType:e}),value:h});return(0,U.jsxs)(v,{stickyHeader:!0,back:{href:s.settings,label:x.backToSettings},action:d.length>1?(0,U.jsx)(F,{members:d,onChange:e=>o.changeFilters({actorUserId:e}),value:f}):void 0,title:x.title,toolbar:g,children:[(0,U.jsxs)(u,{spacing:1.5,children:[c.activities.length===0&&!o.loading?(0,U.jsx)(i,{color:`textSecondary`,sx:{py:4,textAlign:`center`},variant:`body2`,children:x.empty}):(0,U.jsx)(_,{sx:{opacity:o.loading?.7:1},children:l.map(t=>(0,U.jsxs)(u,{spacing:.75,children:[(0,U.jsx)(i,{component:`h2`,sx:{color:`text.secondary`,fontWeight:700,px:1},variant:`body2`,children:t.label}),(0,U.jsx)(p,{disablePadding:!0,sx:{overflow:`hidden`},children:t.activities.map((t,n)=>{let r=D(t);return(0,U.jsxs)(W.Fragment,{children:[n>0?(0,U.jsx)(m,{}):null,(0,U.jsx)(N,{actor:E(c.members,t),actorUserId:t.actorUserId,canUndo:e&&r.kind===`available`,onOpen:()=>o.openDetail(t.id),onUndo:()=>void o.undo(t),targetText:de(t,c.names),time:ce(t.createdAt),undone:r.kind===`undone`,verb:le(t)})]},t.id)})})]},t.key))}),o.loadError?(0,U.jsx)(i,{color:`error`,sx:{textAlign:`center`},variant:`body2`,children:o.loadError}):null,(0,U.jsx)(L,{enabled:c.nextCursor!==null&&!o.loadError,isLoading:o.loading,onVisible:o.loadMore})]}),(0,U.jsx)(A,{activity:o.selected,actor:o.selected?E(c.members,o.selected):null,canUndo:e,names:c.names,now:r,onClose:o.closeDetail,onUndo:e=>void o.undo(e)})]})}var U,W,G,_e=t((()=>{U=r(),l(),h(),d(),a(),W=e(n()),f(),g(),b(),o(),se(),I(),P(),ue(),M(),ee(),O(),ge(),G=[null,...fe],V.__docgenInfo={description:`操作记录的对象类型筛选（全部 / 记录 / 商家…）；加载画面里显示「全部」选中的同一排。`,methods:[],displayName:`ActivityTargetTypeFilterRow`,props:{onChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(type: ActivityFilterType | null) => void`,signature:{arguments:[{type:{name:`union`,raw:`ActivityFilterType | null`,elements:[{name:`ActivityFilterType`},{name:`null`}]},name:`type`}],return:{name:`void`}}},description:``},value:{required:!0,tsType:{name:`union`,raw:`ActivityFilterType | null`,elements:[{name:`ActivityFilterType`},{name:`null`}]},description:``}}},H.__docgenInfo={description:`操作记录（#1324）：谁对哪笔记录做了什么，7 天内可以撤回。`,methods:[],displayName:`ActivityLogTemplate`,props:{canUndo:{required:!0,tsType:{name:`boolean`},description:`当前用户能否写记录（只读成员看不到撤回）。`},initialPage:{required:!0,tsType:{name:`ActivityLogPage`},description:``},loadPageAction:{required:!0,tsType:{name:`LoadActivityLogPageAction`},description:``},now:{required:!1,tsType:{name:`Date`},description:`「今天 / 昨天」的基准时间；Story 与测试里固定。`},undoAction:{required:!0,tsType:{name:`UndoLedgerActivityAction`},description:``}}}})),K,q,J,Y,X,Z,Q,$;t((()=>{K=r(),y(),re(),_e(),q={title:`Templates/Settings/ActivityLogTemplate`,component:H,args:{canUndo:!0,initialPage:w,loadPageAction:async()=>({page:w}),now:ae,undoAction:async()=>({result:{skipped:0,undone:1}})},decorators:[e=>(0,K.jsx)(ne,{children:(0,K.jsx)(e,{})})]},J={name:`操作记录`},Y={name:`只读成员`,args:{canUndo:!1}},X={name:`没有记录`,args:{initialPage:{...w,activities:[]}}},Z={name:`商家合并与改名`,args:{initialPage:{...w,activities:[oe,C({createdAt:`2026-12-23T01:00:00.000Z`,id:`activity-rename`,targets:[T()]}),...w.activities]}}},Q={name:`账本设置、成员与导入`,args:{initialPage:{...w,activities:[ie,C({createdAt:`2026-12-23T01:30:00.000Z`,id:`activity-ledger`,targets:[S()]}),C({actorUserId:`user-b`,createdAt:`2026-12-23T01:00:00.000Z`,id:`activity-join`,targets:[S({after:{failureCount:null,name:`小美`,role:`member`,successCount:null},afterSnapshot:null,before:null,beforeSnapshot:null,change:`create`,targetId:`member-b`,targetType:`member`})]})]}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "操作记录"
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "只读成员",
  args: {
    canUndo: false
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "没有记录",
  args: {
    initialPage: {
      ...activityLogPageFixture,
      activities: []
    }
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "商家合并与改名",
  args: {
    initialPage: {
      ...activityLogPageFixture,
      activities: [merchantMergeActivity, ledgerActivity({
        createdAt: "2026-12-23T01:00:00.000Z",
        id: "activity-rename",
        targets: [entityTarget()]
      }), ...activityLogPageFixture.activities]
    }
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "账本设置、成员与导入",
  args: {
    initialPage: {
      ...activityLogPageFixture,
      activities: [importActivity, ledgerActivity({
        createdAt: "2026-12-23T01:30:00.000Z",
        id: "activity-ledger",
        targets: [settingTarget()]
      }), ledgerActivity({
        actorUserId: "user-b",
        createdAt: "2026-12-23T01:00:00.000Z",
        id: "activity-join",
        targets: [settingTarget({
          after: {
            failureCount: null,
            name: "小美",
            role: "member",
            successCount: null
          },
          afterSnapshot: null,
          before: null,
          beforeSnapshot: null,
          change: "create",
          targetId: "member-b",
          targetType: "member"
        })]
      })]
    }
  }
}`,...Q.parameters?.docs?.source}}},$=[`Default`,`ReadOnly`,`Empty`,`Entities`,`Settings`]}))();export{J as Default,X as Empty,Z as Entities,Y as ReadOnly,Q as Settings,$ as __namedExportsOrder,q as default};