import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-TqkYC-e7.js";import{n as o,t as s}from"./MenuItem-YRFLbkF-.js";import{n as c,t as l}from"./Button-B9uMw-rm.js";import{a as u,l as d}from"./paths-Diqhlezq.js";import{n as f,t as p}from"./Chip-xfywJelV.js";import{n as m,t as h}from"./Stack-dP4jPzy-.js";import{r as g,t as _}from"./DataItemCard-qfBmXZgS.js";import{n as ee,t as v}from"./Divider-CLVLvgRT.js";import{t as te}from"./Menu--75igllm.js";import{t as y}from"./Menu-BAyzBKUL.js";import{n as b,t as ne}from"./DataItemCardList-voZzOKqU.js";import{n as re,t as ie}from"./SettingsPageLayout-BuIRt2P9.js";import{n as x,r as ae,t as oe}from"./ConfirmDialogProvider-BJY5jNfy.js";import{n as se,t as S}from"./ArrowDropDownRounded-C9u1Ji21.js";import{n as C,t as w}from"./activityLogMessages-D2yXEeuK.js";import{c as ce,d as T,l as E,n as D,o as le,s as ue,t as de,u as fe}from"./activityLogFixtures-D4ROYx7N.js";import{a as O,c as k,d as A,f as pe,i as j,l as M,n as N,o as P,p as F,r as I,s as L,t as R,u as z}from"./ActivityLogDetailDrawer-GCqC_C2n.js";import{n as B,t as me}from"./ActivityLogRow-BI-IIyGe.js";import{n as he,t as ge}from"./LoadMoreOnVisible-Dw-Jc_B7.js";import{n as _e,t as ve}from"./useBackgroundTask-DaVAE7UV.js";function ye(e,t){let n=new Set(e.activities.map(e=>e.id));return{activities:[...e.activities,...t.activities.filter(e=>!n.has(e.id))],members:{...e.members,...t.members},names:{accounts:{...e.names.accounts,...t.names.accounts},categories:{...e.names.categories,...t.names.categories},merchants:{...e.names.merchants,...t.names.merchants}},nextCursor:t.nextCursor}}function be({initialPage:e,loadPageAction:t,undoAction:n}){let r=ae(),[i,a]=(0,V.useState)(e),[o,s]=(0,V.useState)({actorUserId:null,targetType:null}),[c,l]=(0,V.useState)(null),[u,d]=(0,V.useState)(null),[f,p]=_e(),m=(0,V.useCallback)(async e=>{let n=await t({...e,before:null});if(n.page){let e=n.page;a(t=>({...e,members:{...t.members,...e.members}})),d(null)}else d(n.error??w.loadMoreFailed)},[t]),h=(0,V.useCallback)(e=>{let t={...o,...e};s(t),p(()=>m(t))},[o,m,p]),g=(0,V.useCallback)(()=>{let e=i.nextCursor;e&&p(async()=>{let n=await t({...o,before:e});if(n.page){let e=n.page;a(t=>ye(t,e)),d(null)}else d(n.error??w.loadMoreFailed)})},[o,t,i.nextCursor,p]),_=(0,V.useCallback)(async e=>{let t=k(e);t.kind===`available`&&await r({action:async()=>{let t=await n(e.id);return t.result?(await m(o),null):t.error??w.loadMoreFailed},confirmLabel:e.targetCount>1?w.confirm.confirmCount(t.undoableCount):w.confirm.confirm,description:t.blockedCount>0?w.confirm.partial(t.blockedCount):I(e)?w.confirm.balanceChanges:void 0,pendingLabel:w.confirm.pending,title:w.confirm.title(L(e))})&&l(null)},[r,o,m,n]);return{changeFilters:h,filters:o,closeDetail:()=>l(null),loadError:u,loadMore:g,loading:f,openDetail:l,page:i,selected:i.activities.find(e=>e.id===c)??null,undo:_}}var V,xe=t((()=>{V=e(n()),C(),ve(),x(),A()}));function H({canUndo:e,initialPage:t,loadPageAction:n,now:r,undoAction:a}){let s=be({initialPage:t,loadPageAction:n,undoAction:a}),{page:l}=s,u=z(l.activities,r),p=Object.values(l.members),[h,g]=(0,W.useState)(null),{actorUserId:v,targetType:y}=s.filters,b=v?l.members[v]?.name??w.unknownMember:w.allMembers;return(0,U.jsxs)(ie,{back:{href:d.settings,label:w.backToSettings},title:w.title,children:[(0,U.jsxs)(m,{spacing:1.5,children:[(0,U.jsxs)(m,{direction:`row`,spacing:.75,sx:{overflowX:`auto`,pb:.25,scrollbarWidth:`none`},children:[G.map(e=>(0,U.jsx)(f,{color:e===y?`primary`:`default`,label:e?w.targetLabels[e]:w.allTypes,onClick:()=>{e!==y&&s.changeFilters({targetType:e})},variant:e===y?`filled`:`outlined`},e??`all`)),p.length>1?(0,U.jsxs)(U.Fragment,{children:[(0,U.jsx)(c,{"aria-haspopup":`menu`,color:v?`primary`:`inherit`,endIcon:(0,U.jsx)(S,{}),onClick:e=>g(e.currentTarget),size:`small`,sx:{borderRadius:999,flexShrink:0,ml:`auto`},variant:`outlined`,children:b}),(0,U.jsx)(te,{anchorEl:h,onClose:()=>g(null),open:h!==null,children:[{name:w.allMembers,userId:null},...p].map(e=>(0,U.jsx)(o,{onClick:()=>{g(null),e.userId!==v&&s.changeFilters({actorUserId:e.userId})},selected:e.userId===v,children:e.name},e.userId??`all`))})]}):null]}),l.activities.length===0&&!s.loading?(0,U.jsx)(i,{color:`textSecondary`,sx:{py:4,textAlign:`center`},variant:`body2`,children:w.empty}):(0,U.jsx)(ne,{sx:{opacity:s.loading?.7:1},children:u.map(t=>(0,U.jsxs)(m,{spacing:.75,children:[(0,U.jsx)(i,{component:`h2`,sx:{color:`text.secondary`,fontWeight:700,px:1},variant:`body2`,children:t.label}),(0,U.jsx)(_,{disablePadding:!0,sx:{overflow:`hidden`},children:t.activities.map((t,n)=>{let r=k(t);return(0,U.jsxs)(W.Fragment,{children:[n>0?(0,U.jsx)(ee,{}):null,(0,U.jsx)(me,{actor:O(l.members,t.actorUserId),actorUserId:t.actorUserId,canUndo:e&&r.kind===`available`,onOpen:()=>s.openDetail(t.id),onUndo:()=>void s.undo(t),targetText:P(t,l.names),time:j(t.createdAt),undone:r.kind===`undone`,verb:M(t)})]},t.id)})})]},t.key))}),s.loadError?(0,U.jsx)(i,{color:`error`,sx:{textAlign:`center`},variant:`body2`,children:s.loadError}):null,(0,U.jsx)(ge,{enabled:l.nextCursor!==null&&!s.loadError,isLoading:s.loading,onVisible:s.loadMore})]}),(0,U.jsx)(R,{activity:s.selected,actor:s.selected?O(l.members,s.selected.actorUserId):null,canUndo:e,names:l.names,now:r,onClose:s.closeDetail,onUndo:e=>void s.undo(e)})]})}var U,W,G,Se=t((()=>{U=r(),se(),l(),p(),v(),y(),s(),h(),a(),W=e(n()),g(),b(),C(),u(),pe(),he(),N(),B(),re(),A(),xe(),G=[null,...F],H.__docgenInfo={description:`操作记录（#1324）：谁对哪笔记录做了什么，7 天内可以撤回。`,methods:[],displayName:`ActivityLogTemplate`,props:{canUndo:{required:!0,tsType:{name:`boolean`},description:`当前用户能否写记录（只读成员看不到撤回）。`},initialPage:{required:!0,tsType:{name:`ActivityLogPage`},description:``},loadPageAction:{required:!0,tsType:{name:`LoadActivityLogPageAction`},description:``},now:{required:!1,tsType:{name:`Date`},description:`「今天 / 昨天」的基准时间；Story 与测试里固定。`},undoAction:{required:!0,tsType:{name:`UndoLedgerActivityAction`},description:``}}}})),K,q,J,Y,X,Z,Q,$;t((()=>{K=r(),x(),ce(),Se(),q={title:`Templates/Settings/ActivityLogTemplate`,component:H,args:{canUndo:!0,initialPage:D,loadPageAction:async()=>({page:D}),now:de,undoAction:async()=>({result:{skipped:0,undone:1}})},decorators:[e=>(0,K.jsx)(oe,{children:(0,K.jsx)(e,{})})]},J={name:`操作记录`},Y={name:`只读成员`,args:{canUndo:!1}},X={name:`没有记录`,args:{initialPage:{...D,activities:[]}}},Z={name:`商家合并与改名`,args:{initialPage:{...D,activities:[fe,E({createdAt:`2026-12-23T01:00:00.000Z`,id:`activity-rename`,targets:[le()]}),...D.activities]}}},Q={name:`账本设置、成员与导入`,args:{initialPage:{...D,activities:[ue,E({createdAt:`2026-12-23T01:30:00.000Z`,id:`activity-ledger`,targets:[T()]}),E({actorUserId:`user-b`,createdAt:`2026-12-23T01:00:00.000Z`,id:`activity-join`,targets:[T({after:{failureCount:null,name:`小美`,role:`member`,successCount:null},afterSnapshot:null,before:null,beforeSnapshot:null,change:`create`,targetId:`member-b`,targetType:`member`})]})]}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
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