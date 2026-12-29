import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{_ as i,c as a,n as o,o as s}from"./paths-DUee9mTH.js";import{g as c,h as l,i as ee,o as u}from"./iframe-B6l9OyT9.js";import{n as d,t as f}from"./Chip-LvEfR2UO.js";import{n as p,t as m}from"./Stack-3DUK6jHs.js";import{a as h}from"./account-CULIP-gp.js";import{t as g}from"./accounts-B73scsUN.js";import{i as _,r as v}from"./accountMessages-DMQpKA-k.js";import{n as y,t as b}from"./AccountList-CNPOg7SG.js";import{n as x,t as S}from"./AccountSummaryCard-DTk-_eJk.js";import{n as C,t as w}from"./CreateButton-CkWc6TR6.js";import{n as T,r as E,t as D}from"./SettingsPageLayout-DLOeBPMm.js";import{n as te,t as O}from"./useClearQueryParam-Cg41RRBp.js";import{n as k,t as A}from"./useReturnScrollRestore-B_a1Djbg.js";import{n as j,t as M}from"./useUrlQueryParam-CGbcc42u.js";function N(e){return h.some(t=>t.value===e)?e:B}function P({accounts:e,baseCurrency:t,canManageAccounts:n=!0,saveResult:r=null}){let[s,c]=j(a.type,B),u=N(s),d=o(u===B?null:u),[f]=(0,z.useState)(d);k(f,d);let[m,h]=(0,z.useState)(r),[g,_]=(0,z.useState)(r!==null),[y,x]=(0,z.useState)(r),C=te(`result`);r!==y&&(x(r),r!==null&&(h(r),_(!0)));let w=(0,z.useMemo)(()=>u===`all`?e:e.filter(e=>e.type===u),[e,u]),T=u!==`all`&&w.length===0,E=W[m??`updated`];function O(){_(!1),C()}return(0,R.jsxs)(D,{stickyHeader:!0,action:n?(0,R.jsx)(F,{}):null,back:{href:i.settings,label:v.backToSettings},title:v.title,children:[(0,R.jsxs)(p,{spacing:1.35,children:[(0,R.jsx)(S,{accounts:e,baseCurrency:t}),(0,R.jsx)(I,{onChange:c,value:u}),(0,R.jsx)(b,{accounts:w,canManageAccounts:n,returnTo:d===i.accounts?void 0:d,emptyDescription:T?`请切换其他账户类型。`:n?void 0:`当前账本还没有可查看的账户。`,emptyTitle:T?`该类型下还没有账户`:void 0})]}),(0,R.jsx)(l,{bottomOffset:ee.feedbackBottomOffset,description:E.description,onClose:O,open:g,title:E.title})]})}function F(){return(0,R.jsx)(w,{href:i.accountsNew,size:`small`,sx:E,children:v.create})}function I({onChange:e,value:t}){return(0,R.jsxs)(p,{direction:`row`,spacing:.7,sx:U,children:[(0,R.jsx)(L,{label:v.allTypes,selected:t===`all`,onClick:()=>e?.(`all`)}),h.filter(e=>e.value!==`other`).map(n=>(0,R.jsx)(L,{label:n.label,selected:t===n.value,onClick:()=>e?.(n.value)},n.value))]})}function L({label:e,onClick:t,selected:n}){return(0,R.jsx)(d,{clickable:!0,color:n?`warning`:`default`,label:e,onClick:t,sx:[{fontWeight:800},n?H:V],variant:n?`filled`:`outlined`})}var R,z,B,V,H,U,W,G=t((()=>{R=r(),f(),m(),z=e(n()),C(),_(),s(),A(),M(),c(),y(),x(),u(),T(),O(),g(),B=`all`,V={"@media (hover: hover)":{"&&.MuiChip-clickable:hover":{bgcolor:`action.hover`}},"@media (hover: none)":{"&&.MuiChip-clickable":{bgcolor:`transparent`}}},H={"@media (hover: hover)":{"&&.MuiChip-clickable:hover":{bgcolor:`warning.main`}},"@media (hover: none)":{"&&.MuiChip-clickable":{bgcolor:`warning.main`}}},U={flexWrap:`nowrap`,mx:-.5,overflowX:`auto`,px:.5,scrollbarWidth:`none`,"&::-webkit-scrollbar":{display:`none`}},W={archived:{description:`账户已删除，历史记录不会被删除。`,title:`删除成功`},created:{title:`新增成功`},updated:{title:`保存成功`}},P.__docgenInfo={description:``,methods:[],displayName:`AccountsTemplate`,props:{accounts:{required:!0,tsType:{name:`Array`,elements:[{name:`Account`}],raw:`Account[]`},description:``},baseCurrency:{required:!0,tsType:{name:`string`},description:``},canManageAccounts:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},saveResult:{required:!1,tsType:{name:`union`,raw:`AccountSaveResult | null`,elements:[{name:`union`,raw:`"archived" | "created" | "updated"`,elements:[{name:`literal`,value:`"archived"`},{name:`literal`,value:`"created"`},{name:`literal`,value:`"updated"`}]},{name:`null`}]},description:``,defaultValue:{value:`null`,computed:!1}}}},F.__docgenInfo={description:`账户管理页右上角的「新增账户」；加载画面里也直接显示。`,methods:[],displayName:`AccountCreateButton`},I.__docgenInfo={description:`账户类型筛选：「全部」+ 各账户类型；加载画面里显示「全部」选中的同一排。`,methods:[],displayName:`AccountTypeFilterRow`,props:{onChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(value: AccountTypeFilter) => void`,signature:{arguments:[{type:{name:`union`,raw:`AccountType | "all"`,elements:[{name:`AccountType`},{name:`literal`,value:`"all"`}]},name:`value`}],return:{name:`void`}}},description:``},value:{required:!0,tsType:{name:`union`,raw:`AccountType | "all"`,elements:[{name:`AccountType`},{name:`literal`,value:`"all"`}]},description:``}}}})),K,q,J,Y,X,Z,Q,$;t((()=>{G(),K={title:`Templates/Accounts/AccountsTemplate`,component:P,args:{accounts:[{id:`00000000-0000-4000-8000-000000000001`,name:`三菱UFJ银行`,type:`bank`,currency:`JPY`,initial_balance:1e5,current_balance:85e3,ledger_rate:1,sort_order:1,created_at:`2026-01-01T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-1`,user_id:`user-1`,kind:`member`,placeholder_id:null,display_name:`本地开发用户`,email:`local1@example.test`,display_color:`sky`,role:`owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000002`,name:`PayPay`,type:`e_money`,currency:`JPY`,initial_balance:0,current_balance:3200,ledger_rate:1,sort_order:2,created_at:`2026-01-02T00:00:00.000Z`,has_transactions:!1,holders:[]}],baseCurrency:`JPY`}},q={name:`账户页面`},J={name:`无账户`,args:{accounts:[]}},Y={name:`保存成功反馈`,args:{saveResult:`updated`}},X={name:`新增成功反馈`,args:{saveResult:`created`}},Z={name:`删除成功反馈`,args:{saveResult:`archived`}},Q={name:`多持有人多账户`,args:{accounts:[{id:`00000000-0000-4000-8000-000000000001`,name:`三菱UFJ银行`,type:`bank`,currency:`JPY`,initial_balance:1e5,current_balance:85e3,ledger_rate:1,sort_order:1,created_at:`2026-01-01T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-1`,user_id:`user-1`,kind:`member`,placeholder_id:null,display_name:`本地开发用户`,email:`local1@example.test`,display_color:`sky`,role:`co_owner`,share_ratio:null},{id:`holder-2`,user_id:`user-2`,kind:`member`,placeholder_id:null,display_name:`本地开发用户2`,email:`local2@example.test`,display_color:`sakura`,role:`co_owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000002`,name:`楽天カード`,type:`credit_card`,currency:`JPY`,initial_balance:0,current_balance:-12500,ledger_rate:1,sort_order:2,created_at:`2026-01-02T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-3`,user_id:`user-2`,kind:`member`,placeholder_id:null,display_name:`本地开发用户2`,email:`local2@example.test`,display_color:`sakura`,role:`owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000003`,name:`PayPay`,type:`e_money`,currency:`JPY`,initial_balance:0,current_balance:3200,ledger_rate:1,sort_order:3,created_at:`2026-01-03T00:00:00.000Z`,has_transactions:!1,holders:[]}]}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "账户页面"
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "无账户",
  args: {
    accounts: []
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "保存成功反馈",
  args: {
    saveResult: "updated"
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "新增成功反馈",
  args: {
    saveResult: "created"
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "删除成功反馈",
  args: {
    saveResult: "archived"
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "多持有人多账户",
  args: {
    accounts: [{
      id: "00000000-0000-4000-8000-000000000001",
      name: "三菱UFJ银行",
      type: "bank",
      currency: "JPY",
      initial_balance: 100000,
      current_balance: 85000,
      ledger_rate: 1,
      sort_order: 1,
      created_at: "2026-01-01T00:00:00.000Z",
      has_transactions: false,
      holders: [{
        id: "holder-1",
        user_id: "user-1",
        kind: "member" as const,
        placeholder_id: null,
        display_name: "本地开发用户",
        email: "local1@example.test",
        display_color: "sky",
        role: "co_owner",
        share_ratio: null
      }, {
        id: "holder-2",
        user_id: "user-2",
        kind: "member" as const,
        placeholder_id: null,
        display_name: "本地开发用户2",
        email: "local2@example.test",
        display_color: "sakura",
        role: "co_owner",
        share_ratio: null
      }]
    }, {
      id: "00000000-0000-4000-8000-000000000002",
      name: "楽天カード",
      type: "credit_card",
      currency: "JPY",
      initial_balance: 0,
      current_balance: -12500,
      ledger_rate: 1,
      sort_order: 2,
      created_at: "2026-01-02T00:00:00.000Z",
      has_transactions: false,
      holders: [{
        id: "holder-3",
        user_id: "user-2",
        kind: "member" as const,
        placeholder_id: null,
        display_name: "本地开发用户2",
        email: "local2@example.test",
        display_color: "sakura",
        role: "owner",
        share_ratio: null
      }]
    }, {
      id: "00000000-0000-4000-8000-000000000003",
      name: "PayPay",
      type: "e_money",
      currency: "JPY",
      initial_balance: 0,
      current_balance: 3200,
      ledger_rate: 1,
      sort_order: 3,
      created_at: "2026-01-03T00:00:00.000Z",
      has_transactions: false,
      holders: []
    }]
  }
}`,...Q.parameters?.docs?.source}}},$=[`Default`,`Empty`,`SaveSucceeded`,`CreateSucceeded`,`ArchiveSucceeded`,`MultipleHolders`]}))();export{Z as ArchiveSucceeded,X as CreateSucceeded,q as Default,J as Empty,Q as MultipleHolders,Y as SaveSucceeded,$ as __namedExportsOrder,K as default};