import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-TqkYC-e7.js";import{n as o,t as s}from"./MenuItem-NTYojO-C.js";import{n as c,t as l}from"./Button-B9uMw-rm.js";import{a as u,d}from"./paths-p_7D0QY7.js";import{n as f,t as p}from"./Chip-xfywJelV.js";import{n as m,t as h}from"./Stack-dP4jPzy-.js";import{r as g,t as _}from"./DataItemCard-DBcYNH_d.js";import{n as ee,t as v}from"./Divider-CLVLvgRT.js";import{t as te}from"./Menu-C9o-tGez.js";import{t as y}from"./Menu-A9xUkc2r.js";import{n as b,t as ne}from"./DataItemCardList-C4-X9DQ5.js";import{n as x,t as re}from"./SettingsPageLayout-C19qcbyA.js";import{n as S,r as ie,t as ae}from"./ConfirmDialogProvider-DHeyy28s.js";import{n as oe,t as C}from"./ArrowDropDownRounded-C9u1Ji21.js";import{n as w,t as T}from"./activityLogMessages-CgJ1MixG.js";import{c as se,d as E,l as D,n as O,o as ce,s as le,t as ue,u as de}from"./activityLogFixtures-D4ROYx7N.js";import{a as k,c as A,d as j,f as fe,i as M,l as N,n as P,o as F,p as I,r as L,s as R,t as z,u as B}from"./ActivityLogDetailDrawer-B6lKEKF0.js";import{n as pe,t as me}from"./ActivityLogRow-BE0zzCpv.js";import{n as he,t as ge}from"./LoadMoreOnVisible-CsRYH6Q6.js";import{n as _e,t as ve}from"./useBackgroundTask-DaVAE7UV.js";function ye(e,t){let n=new Set(e.activities.map(e=>e.id));return{activities:[...e.activities,...t.activities.filter(e=>!n.has(e.id))],members:{...e.members,...t.members},names:{accounts:{...e.names.accounts,...t.names.accounts},categories:{...e.names.categories,...t.names.categories},merchants:{...e.names.merchants,...t.names.merchants}},nextCursor:t.nextCursor}}function be({initialPage:e,loadPageAction:t,undoAction:n}){let r=ie(),[i,a]=(0,V.useState)(e),[o,s]=(0,V.useState)({actorUserId:null,targetType:null}),[c,l]=(0,V.useState)(null),[u,d]=(0,V.useState)(null),[f,p]=_e(),m=(0,V.useCallback)(async e=>{let n=await t({...e,before:null});if(n.page){let e=n.page;a(t=>({...e,members:{...t.members,...e.members}})),d(null)}else d(n.error??T.loadMoreFailed)},[t]),h=(0,V.useCallback)(e=>{let t={...o,...e};s(t),p(()=>m(t))},[o,m,p]),g=(0,V.useCallback)(()=>{let e=i.nextCursor;e&&p(async()=>{let n=await t({...o,before:e});if(n.page){let e=n.page;a(t=>ye(t,e)),d(null)}else d(n.error??T.loadMoreFailed)})},[o,t,i.nextCursor,p]),_=(0,V.useCallback)(async e=>{let t=A(e);t.kind===`available`&&await r({action:async()=>{let t=await n(e.id);return t.result?(await m(o),null):t.error??T.loadMoreFailed},confirmLabel:e.targetCount>1?T.confirm.confirmCount(t.undoableCount):T.confirm.confirm,description:t.blockedCount>0?T.confirm.partial(t.blockedCount):L(e)?T.confirm.balanceChanges:void 0,pendingLabel:T.confirm.pending,title:T.confirm.title(R(e))})&&l(null)},[r,o,m,n]);return{changeFilters:h,filters:o,closeDetail:()=>l(null),loadError:u,loadMore:g,loading:f,openDetail:l,page:i,selected:i.activities.find(e=>e.id===c)??null,undo:_}}var V,xe=t((()=>{V=e(n()),w(),ve(),S(),j()}));function H({canUndo:e,initialPage:t,loadPageAction:n,now:r,undoAction:a}){let s=be({initialPage:t,loadPageAction:n,undoAction:a}),{page:l}=s,u=B(l.activities,r),p=Object.values(l.members),[h,g]=(0,W.useState)(null),{actorUserId:v,targetType:y}=s.filters,b=v?l.members[v]?.name??T.unknownMember:T.allMembers,x=(0,U.jsxs)(m,{direction:`row`,spacing:.75,sx:{overflowX:`auto`,pb:.25,scrollbarWidth:`none`},children:[G.map(e=>(0,U.jsx)(f,{color:e===y?`primary`:`default`,label:e?T.targetLabels[e]:T.allTypes,onClick:()=>{e!==y&&s.changeFilters({targetType:e})},variant:e===y?`filled`:`outlined`},e??`all`)),p.length>1?(0,U.jsxs)(U.Fragment,{children:[(0,U.jsx)(c,{"aria-haspopup":`menu`,color:v?`primary`:`inherit`,endIcon:(0,U.jsx)(C,{}),onClick:e=>g(e.currentTarget),size:`small`,sx:{borderRadius:999,flexShrink:0,ml:`auto`},variant:`outlined`,children:b}),(0,U.jsx)(te,{anchorEl:h,onClose:()=>g(null),open:h!==null,children:[{name:T.allMembers,userId:null},...p].map(e=>(0,U.jsx)(o,{onClick:()=>{g(null),e.userId!==v&&s.changeFilters({actorUserId:e.userId})},selected:e.userId===v,children:e.name},e.userId??`all`))})]}):null]});return(0,U.jsxs)(re,{stickyHeader:!0,back:{href:d.settings,label:T.backToSettings},title:T.title,toolbar:x,children:[(0,U.jsxs)(m,{spacing:1.5,children:[l.activities.length===0&&!s.loading?(0,U.jsx)(i,{color:`textSecondary`,sx:{py:4,textAlign:`center`},variant:`body2`,children:T.empty}):(0,U.jsx)(ne,{sx:{opacity:s.loading?.7:1},children:u.map(t=>(0,U.jsxs)(m,{spacing:.75,children:[(0,U.jsx)(i,{component:`h2`,sx:{color:`text.secondary`,fontWeight:700,px:1},variant:`body2`,children:t.label}),(0,U.jsx)(_,{disablePadding:!0,sx:{overflow:`hidden`},children:t.activities.map((t,n)=>{let r=A(t);return(0,U.jsxs)(W.Fragment,{children:[n>0?(0,U.jsx)(ee,{}):null,(0,U.jsx)(me,{actor:k(l.members,t.actorUserId),actorUserId:t.actorUserId,canUndo:e&&r.kind===`available`,onOpen:()=>s.openDetail(t.id),onUndo:()=>void s.undo(t),targetText:F(t,l.names),time:M(t.createdAt),undone:r.kind===`undone`,verb:N(t)})]},t.id)})})]},t.key))}),s.loadError?(0,U.jsx)(i,{color:`error`,sx:{textAlign:`center`},variant:`body2`,children:s.loadError}):null,(0,U.jsx)(ge,{enabled:l.nextCursor!==null&&!s.loadError,isLoading:s.loading,onVisible:s.loadMore})]}),(0,U.jsx)(z,{activity:s.selected,actor:s.selected?k(l.members,s.selected.actorUserId):null,canUndo:e,names:l.names,now:r,onClose:s.closeDetail,onUndo:e=>void s.undo(e)})]})}var U,W,G,Se=t((()=>{U=r(),oe(),l(),p(),v(),y(),s(),h(),a(),W=e(n()),g(),b(),w(),u(),fe(),he(),P(),pe(),x(),j(),xe(),G=[null,...I],H.__docgenInfo={description:`操作记录（#1324）：谁对哪笔记录做了什么，7 天内可以撤回。`,methods:[],displayName:`ActivityLogTemplate`,props:{canUndo:{required:!0,tsType:{name:`boolean`},description:`当前用户能否写记录（只读成员看不到撤回）。`},initialPage:{required:!0,tsType:{name:`ActivityLogPage`},description:``},loadPageAction:{required:!0,tsType:{name:`LoadActivityLogPageAction`},description:``},now:{required:!1,tsType:{name:`Date`},description:`「今天 / 昨天」的基准时间；Story 与测试里固定。`},undoAction:{required:!0,tsType:{name:`UndoLedgerActivityAction`},description:``}}}})),K,q,J,Y,X,Z,Q,$;t((()=>{K=r(),S(),se(),Se(),q={title:`Templates/Settings/ActivityLogTemplate`,component:H,args:{canUndo:!0,initialPage:O,loadPageAction:async()=>({page:O}),now:ue,undoAction:async()=>({result:{skipped:0,undone:1}})},decorators:[e=>(0,K.jsx)(ae,{children:(0,K.jsx)(e,{})})]},J={name:`操作记录`},Y={name:`只读成员`,args:{canUndo:!1}},X={name:`没有记录`,args:{initialPage:{...O,activities:[]}}},Z={name:`商家合并与改名`,args:{initialPage:{...O,activities:[de,D({createdAt:`2026-12-23T01:00:00.000Z`,id:`activity-rename`,targets:[ce()]}),...O.activities]}}},Q={name:`账本设置、成员与导入`,args:{initialPage:{...O,activities:[le,D({createdAt:`2026-12-23T01:30:00.000Z`,id:`activity-ledger`,targets:[E()]}),D({actorUserId:`user-b`,createdAt:`2026-12-23T01:00:00.000Z`,id:`activity-join`,targets:[E({after:{failureCount:null,name:`小美`,role:`member`,successCount:null},afterSnapshot:null,before:null,beforeSnapshot:null,change:`create`,targetId:`member-b`,targetType:`member`})]})]}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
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