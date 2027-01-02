import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{i,r as a}from"./translate-Csb7056x.js";import{r as o,t as s}from"./translatedMessages-qT59TcSQ.js";import{S as c,d as l,l as u,n as d}from"./paths-CzVD3syl.js";import{g as f,h as ee,i as te,o as p}from"./iframe-DAh_ym_7.js";import{n as m,t as h}from"./Chip-rAxk-nO9.js";import{n as g,t as _}from"./Stack-3DUK6jHs.js";import{a as v}from"./account-dYEGzEJU.js";import{t as y}from"./accounts-Do5-S4bD.js";import{n as b,t as x}from"./AccountList-CnxTDj50.js";import{n as S,t as ne}from"./AccountSummaryCard-B0_XmEhD.js";import{n as C,r as w}from"./CreateButton-CbMjke9L.js";import{n as T,t as E}from"./useUrlQueryParam-CGbcc42u.js";import{n as D,t as O}from"./useClearQueryParam-Cg41RRBp.js";import{n as k,t as A}from"./SettingsPageLayout-B-b7SV6I.js";import{n as re,t as ie}from"./useReturnScrollRestore-B_a1Djbg.js";function j(e){return v.some(t=>t.value===e)?e:R}function M({accounts:e,baseCurrency:t,canManageAccounts:n=!0,saveResult:r=null}){let[a,o]=T(l.type,R),s=j(a),u=d(s===R?null:s),[f]=(0,L.useState)(u);re(f,u);let[p,m]=(0,L.useState)(r),[h,_]=(0,L.useState)(r!==null),[v,y]=(0,L.useState)(r),b=D(`result`);r!==v&&(y(r),r!==null&&(m(r),_(!0)));let S=(0,L.useMemo)(()=>s===`all`?e:e.filter(e=>e.type===s),[e,s]),C=s!==`all`&&S.length===0,w=H[p??`updated`];function E(){_(!1),b()}return(0,I.jsxs)(A,{stickyHeader:!0,action:n?(0,I.jsx)(N,{}):null,back:{href:c.settings,label:i(`account.page.backToSettings`)},title:i(`account.page.title`),children:[(0,I.jsxs)(g,{spacing:1.35,children:[(0,I.jsx)(ne,{accounts:e,baseCurrency:t}),(0,I.jsx)(P,{onChange:o,value:s}),(0,I.jsx)(x,{accounts:S,returnTo:u===c.accounts?void 0:u,emptyDescription:C?i(`accountUi.Accounts.emptyFilteredDescription`):n?void 0:i(`accountUi.Accounts.emptyDescription`),emptyTitle:C?i(`accountUi.Accounts.emptyFilteredTitle`):void 0})]}),(0,I.jsx)(ee,{bottomOffset:te.feedbackBottomOffset,description:w.description,onClose:E,open:h,title:w.title})]})}function N(){return(0,I.jsx)(C,{label:i(`account.page.create`),href:c.accountsNew})}function P({onChange:e,value:t}){return(0,I.jsxs)(g,{direction:`row`,spacing:.7,sx:V,children:[(0,I.jsx)(F,{label:i(`account.page.allTypes`),selected:t===`all`,onClick:()=>e?.(`all`)}),v.filter(e=>e.value!==`other`).map(n=>(0,I.jsx)(F,{label:n.label,selected:t===n.value,onClick:()=>e?.(n.value)},n.value))]})}function F({label:e,onClick:t,selected:n}){return(0,I.jsx)(m,{clickable:!0,color:n?`warning`:`default`,label:e,onClick:t,sx:[{fontWeight:800},n?B:z],variant:n?`filled`:`outlined`})}var I,L,R,z,B,V,H,U=t((()=>{I=r(),h(),_(),L=e(n()),w(),a(),s(),u(),ie(),E(),f(),b(),S(),p(),k(),O(),y(),R=`all`,z={"@media (hover: hover)":{"&&.MuiChip-clickable:hover":{bgcolor:`action.hover`}},"@media (hover: none)":{"&&.MuiChip-clickable":{bgcolor:`transparent`}}},B={"@media (hover: hover)":{"&&.MuiChip-clickable:hover":{bgcolor:`warning.main`}},"@media (hover: none)":{"&&.MuiChip-clickable":{bgcolor:`warning.main`}}},V={flexWrap:`nowrap`,mx:-.5,overflowX:`auto`,px:.5,scrollbarWidth:`none`,"&::-webkit-scrollbar":{display:`none`}},H={archived:o({description:`accountUi.Accounts.deletedDescription`,title:`accountUi.Accounts.deletedTitle`}),created:o({title:`accountUi.Accounts.createdTitle`}),updated:o({title:`accountUi.Accounts.savedTitle`})},M.__docgenInfo={description:``,methods:[],displayName:`AccountsTemplate`,props:{accounts:{required:!0,tsType:{name:`Array`,elements:[{name:`Account`}],raw:`Account[]`},description:``},baseCurrency:{required:!0,tsType:{name:`string`},description:``},canManageAccounts:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},saveResult:{required:!1,tsType:{name:`union`,raw:`AccountSaveResult | null`,elements:[{name:`union`,raw:`"archived" | "created" | "updated"`,elements:[{name:`literal`,value:`"archived"`},{name:`literal`,value:`"created"`},{name:`literal`,value:`"updated"`}]},{name:`null`}]},description:``,defaultValue:{value:`null`,computed:!1}}}},N.__docgenInfo={description:`账户管理页右上角的「新增账户」；加载画面里也直接显示。`,methods:[],displayName:`AccountCreateButton`},P.__docgenInfo={description:`账户类型筛选：「全部」+ 各账户类型；加载画面里显示「全部」选中的同一排。`,methods:[],displayName:`AccountTypeFilterRow`,props:{onChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(value: AccountTypeFilter) => void`,signature:{arguments:[{type:{name:`union`,raw:`AccountType | "all"`,elements:[{name:`AccountType`},{name:`literal`,value:`"all"`}]},name:`value`}],return:{name:`void`}}},description:``},value:{required:!0,tsType:{name:`union`,raw:`AccountType | "all"`,elements:[{name:`AccountType`},{name:`literal`,value:`"all"`}]},description:``}}}})),W,G,K,q,J,Y,X,Z,Q,$;t((()=>{U(),W=[{id:`00000000-0000-4000-8000-000000000001`,name:`三菱UFJ银行`,type:`bank`,currency:`JPY`,initial_balance:1e5,current_balance:85e3,ledger_rate:1,sort_order:1,created_at:`2026-01-01T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-1`,user_id:`user-1`,kind:`member`,placeholder_id:null,display_name:`本地开发用户`,email:`local1@example.test`,display_color:`sky`,role:`owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000002`,name:`PayPay`,type:`e_money`,currency:`JPY`,initial_balance:0,current_balance:3200,ledger_rate:1,sort_order:2,created_at:`2026-01-02T00:00:00.000Z`,has_transactions:!1,holders:[]}],G={title:`Templates/Accounts/AccountsTemplate`,component:M,args:{accounts:W,baseCurrency:`JPY`}},K={name:`账户页面`},q={name:`无账户`,args:{accounts:[]}},J={name:`保存成功反馈`,args:{saveResult:`updated`}},Y={name:`新增成功反馈`,args:{saveResult:`created`}},X={name:`删除成功反馈`,args:{saveResult:`archived`}},Z={name:`多持有人多账户`,args:{accounts:[{id:`00000000-0000-4000-8000-000000000001`,name:`三菱UFJ银行`,type:`bank`,currency:`JPY`,initial_balance:1e5,current_balance:85e3,ledger_rate:1,sort_order:1,created_at:`2026-01-01T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-1`,user_id:`user-1`,kind:`member`,placeholder_id:null,display_name:`本地开发用户`,email:`local1@example.test`,display_color:`sky`,role:`co_owner`,share_ratio:null},{id:`holder-2`,user_id:`user-2`,kind:`member`,placeholder_id:null,display_name:`本地开发用户2`,email:`local2@example.test`,display_color:`sakura`,role:`co_owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000002`,name:`楽天カード`,type:`credit_card`,currency:`JPY`,initial_balance:0,current_balance:-12500,ledger_rate:1,sort_order:2,created_at:`2026-01-02T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-3`,user_id:`user-2`,kind:`member`,placeholder_id:null,display_name:`本地开发用户2`,email:`local2@example.test`,display_color:`sakura`,role:`owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000003`,name:`PayPay`,type:`e_money`,currency:`JPY`,initial_balance:0,current_balance:3200,ledger_rate:1,sort_order:3,created_at:`2026-01-03T00:00:00.000Z`,has_transactions:!1,holders:[]}]}},Q={name:`含已停用的账户`,args:{accounts:[{...W[1],id:`00000000-0000-4000-8000-000000000003`,is_disabled:!0,name:`旧楽天カード`,type:`credit_card`},...W]}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  name: "账户页面"
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "无账户",
  args: {
    accounts: []
  }
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "保存成功反馈",
  args: {
    saveResult: "updated"
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "新增成功反馈",
  args: {
    saveResult: "created"
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "删除成功反馈",
  args: {
    saveResult: "archived"
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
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
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "含已停用的账户",
  args: {
    accounts: [{
      ...accounts[1]!,
      id: "00000000-0000-4000-8000-000000000003",
      is_disabled: true,
      name: "旧楽天カード",
      type: "credit_card"
    }, ...accounts]
  }
}`,...Q.parameters?.docs?.source}}},$=[`Default`,`Empty`,`SaveSucceeded`,`CreateSucceeded`,`ArchiveSucceeded`,`MultipleHolders`,`WithDisabledAccount`]}))();export{X as ArchiveSucceeded,Y as CreateSucceeded,K as Default,q as Empty,Z as MultipleHolders,J as SaveSucceeded,Q as WithDisabledAccount,$ as __namedExportsOrder,G as default};