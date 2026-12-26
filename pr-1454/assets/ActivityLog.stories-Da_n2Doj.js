import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-TqkYC-e7.js";import{a as o,p as s}from"./paths-CZ1IQVNn.js";import{_ as c,g as l,i as u,o as d}from"./iframe-h2Btn6AE.js";import{n as f,t as p}from"./Chip-BrvpgzUu.js";import{n as m,t as h}from"./Stack-dP4jPzy-.js";import{i as g,t as _}from"./DataItemCard-B-IEbS9U.js";import{n as v,t as y}from"./Divider-CLVLvgRT.js";import{n as ee,t as te}from"./DataItemCardList-Cgq_IKec.js";import{n as ne,t as re}from"./SettingsPageLayout-C6B2Jdre.js";import{n as b,r as ie,t as ae}from"./ConfirmDialogProvider-DfTOTkcH.js";import{n as x,t as S}from"./activityLogMessages-Dg_eSaYu.js";import{c as oe,d as C,l as w,n as T,o as se,s as ce,t as le,u as ue}from"./activityLogFixtures-COjRgF0S.js";import{a as E,c as D,d as O,f as de,i as fe,l as pe,n as me,o as k,p as A,r as j,s as M,t as N,u as P}from"./ActivityLogDetailDrawer-DN8Hz6Wz.js";import{n as F,t as I}from"./ActivityLogRow-DR5DGKNw.js";import{n as L,t as R}from"./ActivityMemberFilter-DFRcZJ9e.js";import{n as he,t as ge}from"./LoadMoreOnVisible-CYRNwsez.js";import{n as _e,t as ve}from"./useBackgroundTask-DaVAE7UV.js";function ye(e,t){let n=new Set(e.activities.map(e=>e.id));return{activities:[...e.activities,...t.activities.filter(e=>!n.has(e.id))],members:{...e.members,...t.members},names:{accounts:{...e.names.accounts,...t.names.accounts},categories:{...e.names.categories,...t.names.categories},merchants:{...e.names.merchants,...t.names.merchants}},nextCursor:t.nextCursor}}function z({initialPage:e,loadPageAction:t,undoAction:n}){let r=ie(),[i,a]=(0,B.useState)(e),[o,s]=(0,B.useState)({actorUserId:null,targetType:null}),[c,l]=(0,B.useState)(null),[u,d]=(0,B.useState)(null),[f,p]=(0,B.useState)(!1),[m,h]=_e(),g=(0,B.useCallback)(async e=>{let n=await t({...e,before:null});if(n.page){let e=n.page;a(t=>({...e,members:{...t.members,...e.members}})),d(null)}else d(n.error??S.loadMoreFailed)},[t]),_=(0,B.useCallback)(e=>{let t={...o,...e};s(t),h(()=>g(t))},[o,g,h]),v=(0,B.useCallback)(()=>{let e=i.nextCursor;e&&h(async()=>{let n=await t({...o,before:e});if(n.page){let e=n.page;a(t=>ye(t,e)),d(null)}else d(n.error??S.loadMoreFailed)})},[o,t,i.nextCursor,h]),y=(0,B.useCallback)(async e=>{let t=D(e);t.kind===`available`&&await r({action:async()=>{let t=await n(e.id);return t.result?(await g(o),null):t.error??S.loadMoreFailed},confirmLabel:e.targetCount>1?S.confirm.confirmCount(t.undoableCount):S.confirm.confirm,description:t.blockedCount>0?S.confirm.partial(t.blockedCount):j(e)?S.confirm.balanceChanges:void 0,pendingLabel:S.confirm.pending,title:S.confirm.title(M(e))})&&(l(null),p(!0))},[r,o,g,n]);return{changeFilters:_,filters:o,closeDetail:()=>l(null),closeUndoSuccess:()=>p(!1),loadError:u,loadMore:v,loading:m,openDetail:l,page:i,selected:i.activities.find(e=>e.id===c)??null,undo:y,undoSucceeded:f}}var B,be=t((()=>{B=e(n()),x(),ve(),b(),O()}));function V({onChange:e,value:t}){return(0,U.jsx)(m,{direction:`row`,spacing:.75,sx:{overflowX:`auto`,pb:.25,scrollbarWidth:`none`},children:G.map(n=>(0,U.jsx)(f,{color:n===t?`primary`:`default`,label:n?S.targetLabels[n]:S.allTypes,onClick:()=>{n!==t&&e?.(n)},variant:n===t?`filled`:`outlined`},n??`all`))})}function H({canUndo:e,initialPage:t,loadPageAction:n,now:r,undoAction:a}){let o=z({initialPage:t,loadPageAction:n,undoAction:a}),{page:c}=o,d=P(c.activities,r),f=Object.values(c.members),{actorUserId:p,targetType:h}=o.filters,g=(0,U.jsx)(V,{onChange:e=>o.changeFilters({targetType:e}),value:h});return(0,U.jsxs)(re,{stickyHeader:!0,back:{href:s.settings,label:S.backToSettings},action:f.length>1?(0,U.jsx)(R,{members:f,onChange:e=>o.changeFilters({actorUserId:e}),value:p}):void 0,title:S.title,toolbar:g,children:[(0,U.jsxs)(m,{spacing:1.5,children:[c.activities.length===0&&!o.loading?(0,U.jsx)(i,{color:`textSecondary`,sx:{py:4,textAlign:`center`},variant:`body2`,children:S.empty}):(0,U.jsx)(te,{sx:{opacity:o.loading?.7:1},children:d.map(t=>(0,U.jsxs)(m,{spacing:.75,children:[(0,U.jsx)(i,{component:`h2`,sx:{color:`text.secondary`,fontWeight:700,px:1},variant:`body2`,children:t.label}),(0,U.jsx)(_,{disablePadding:!0,sx:{overflow:`hidden`},children:t.activities.map((t,n)=>{let r=D(t);return(0,U.jsxs)(W.Fragment,{children:[n>0?(0,U.jsx)(v,{}):null,(0,U.jsx)(I,{actor:E(c.members,t),actorUserId:t.actorUserId,canUndo:e&&r.kind===`available`,onOpen:()=>o.openDetail(t.id),onUndo:()=>void o.undo(t),targetText:k(t,c.names),time:fe(t.createdAt),undone:r.kind===`undone`,verb:pe(t)})]},t.id)})})]},t.key))}),o.loadError?(0,U.jsx)(i,{color:`error`,sx:{textAlign:`center`},variant:`body2`,children:o.loadError}):null,(0,U.jsx)(ge,{enabled:c.nextCursor!==null&&!o.loadError,isLoading:o.loading,onVisible:o.loadMore})]}),(0,U.jsx)(N,{activity:o.selected,actor:o.selected?E(c.members,o.selected):null,canUndo:e,names:c.names,now:r,onClose:o.closeDetail,onUndo:e=>void o.undo(e)}),(0,U.jsx)(l,{bottomOffset:u.feedbackBottomOffset,onClose:o.closeUndoSuccess,open:o.undoSucceeded,title:S.undoSuccess})]})}var U,W,G,xe=t((()=>{U=r(),p(),y(),h(),a(),W=e(n()),g(),ee(),x(),o(),de(),he(),c(),d(),L(),me(),F(),ne(),O(),be(),G=[null,...A],V.__docgenInfo={description:`操作记录的对象类型筛选（全部 / 记录 / 商家…）；加载画面里显示「全部」选中的同一排。`,methods:[],displayName:`ActivityTargetTypeFilterRow`,props:{onChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(type: ActivityFilterType | null) => void`,signature:{arguments:[{type:{name:`union`,raw:`ActivityFilterType | null`,elements:[{name:`ActivityFilterType`},{name:`null`}]},name:`type`}],return:{name:`void`}}},description:``},value:{required:!0,tsType:{name:`union`,raw:`ActivityFilterType | null`,elements:[{name:`ActivityFilterType`},{name:`null`}]},description:``}}},H.__docgenInfo={description:`操作记录（#1324）：谁对哪笔记录做了什么，7 天内可以撤回。`,methods:[],displayName:`ActivityLogTemplate`,props:{canUndo:{required:!0,tsType:{name:`boolean`},description:`当前用户能否写记录（只读成员看不到撤回）。`},initialPage:{required:!0,tsType:{name:`ActivityLogPage`},description:``},loadPageAction:{required:!0,tsType:{name:`LoadActivityLogPageAction`},description:``},now:{required:!1,tsType:{name:`Date`},description:`「今天 / 昨天」的基准时间；Story 与测试里固定。`},undoAction:{required:!0,tsType:{name:`UndoLedgerActivityAction`},description:``}}}})),K,q,J,Y,X,Z,Q,$;t((()=>{K=r(),b(),oe(),xe(),q={title:`Templates/Settings/ActivityLogTemplate`,component:H,args:{canUndo:!0,initialPage:T,loadPageAction:async()=>({page:T}),now:le,undoAction:async()=>({result:{skipped:0,undone:1}})},decorators:[e=>(0,K.jsx)(ae,{children:(0,K.jsx)(e,{})})]},J={name:`操作记录`},Y={name:`只读成员`,args:{canUndo:!1}},X={name:`没有记录`,args:{initialPage:{...T,activities:[]}}},Z={name:`商家合并与改名`,args:{initialPage:{...T,activities:[ue,w({createdAt:`2026-12-23T01:00:00.000Z`,id:`activity-rename`,targets:[se()]}),...T.activities]}}},Q={name:`账本设置、成员与导入`,args:{initialPage:{...T,activities:[ce,w({createdAt:`2026-12-23T01:30:00.000Z`,id:`activity-ledger`,targets:[C()]}),w({actorUserId:`user-b`,createdAt:`2026-12-23T01:00:00.000Z`,id:`activity-join`,targets:[C({after:{failureCount:null,name:`小美`,role:`member`,successCount:null},afterSnapshot:null,before:null,beforeSnapshot:null,change:`create`,targetId:`member-b`,targetType:`member`})]})]}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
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