import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./translate-kZg75UZ-.js";import{r as o,t as s}from"./translatedMessages-BPFW_FOz.js";import{S as c,d as l,l as u,n as d}from"./paths-nVGX0f1n.js";import{g as f,h as p,i as ee,o as m}from"./iframe-DzH02K9F.js";import{n as h,t as g}from"./Chip-LvEfR2UO.js";import{n as _,t as v}from"./Stack-3DUK6jHs.js";import{a as y}from"./account-CtgkcQMf.js";import{t as b}from"./accounts-CisOThRp.js";import{n as x,t as te}from"./AccountList-C5Srl5ET.js";import{n as S,t as C}from"./AccountSummaryCard-DgWra9a6.js";import{n as w,r as T}from"./CreateButton-dUO9HVYB.js";import{n as E,t as D}from"./useUrlQueryParam-CGbcc42u.js";import{n as O,t as ne}from"./useClearQueryParam-Cg41RRBp.js";import{n as k,t as A}from"./SettingsPageLayout-CZalrvKr.js";import{n as j,t as M}from"./useReturnScrollRestore-B_a1Djbg.js";function N(e){return y.some(t=>t.value===e)?e:B}function P({accounts:e,baseCurrency:t,canManageAccounts:n=!0,saveResult:r=null}){let[a,o]=E(l.type,B),s=N(a),u=d(s===B?null:s),[f]=(0,z.useState)(u);j(f,u);let[m,h]=(0,z.useState)(r),[g,v]=(0,z.useState)(r!==null),[y,b]=(0,z.useState)(r),x=O(`result`);r!==y&&(b(r),r!==null&&(h(r),v(!0)));let S=(0,z.useMemo)(()=>s===`all`?e:e.filter(e=>e.type===s),[e,s]),w=s!==`all`&&S.length===0,T=W[m??`updated`];function D(){v(!1),x()}return(0,R.jsxs)(A,{stickyHeader:!0,action:n?(0,R.jsx)(F,{}):null,back:{href:c.settings,label:i(`account.page.backToSettings`)},title:i(`account.page.title`),children:[(0,R.jsxs)(_,{spacing:1.35,children:[(0,R.jsx)(C,{accounts:e,baseCurrency:t}),(0,R.jsx)(I,{onChange:o,value:s}),(0,R.jsx)(te,{accounts:S,returnTo:u===c.accounts?void 0:u,emptyDescription:w?i(`accountUi.Accounts.emptyFilteredDescription`):n?void 0:i(`accountUi.Accounts.emptyDescription`),emptyTitle:w?i(`accountUi.Accounts.emptyFilteredTitle`):void 0})]}),(0,R.jsx)(p,{bottomOffset:ee.feedbackBottomOffset,description:T.description,onClose:D,open:g,title:T.title})]})}function F(){return(0,R.jsx)(w,{label:i(`account.page.create`),href:c.accountsNew})}function I({onChange:e,value:t}){return(0,R.jsxs)(_,{direction:`row`,spacing:.7,sx:U,children:[(0,R.jsx)(L,{label:i(`account.page.allTypes`),selected:t===`all`,onClick:()=>e?.(`all`)}),y.filter(e=>e.value!==`other`).map(n=>(0,R.jsx)(L,{label:n.label,selected:t===n.value,onClick:()=>e?.(n.value)},n.value))]})}function L({label:e,onClick:t,selected:n}){return(0,R.jsx)(h,{clickable:!0,color:n?`warning`:`default`,label:e,onClick:t,sx:[{fontWeight:800},n?H:V],variant:n?`filled`:`outlined`})}var R,z,B,V,H,U,W,G=t((()=>{R=r(),g(),v(),z=e(n()),T(),a(),s(),u(),M(),D(),f(),x(),S(),m(),k(),ne(),b(),B=`all`,V={"@media (hover: hover)":{"&&.MuiChip-clickable:hover":{bgcolor:`action.hover`}},"@media (hover: none)":{"&&.MuiChip-clickable":{bgcolor:`transparent`}}},H={"@media (hover: hover)":{"&&.MuiChip-clickable:hover":{bgcolor:`warning.main`}},"@media (hover: none)":{"&&.MuiChip-clickable":{bgcolor:`warning.main`}}},U={flexWrap:`nowrap`,mx:-.5,overflowX:`auto`,px:.5,scrollbarWidth:`none`,"&::-webkit-scrollbar":{display:`none`}},W={archived:o({description:`accountUi.Accounts.deletedDescription`,title:`accountUi.Accounts.deletedTitle`}),created:o({title:`accountUi.Accounts.createdTitle`}),updated:o({title:`accountUi.Accounts.savedTitle`})},P.__docgenInfo={description:``,methods:[],displayName:`AccountsTemplate`,props:{accounts:{required:!0,tsType:{name:`Array`,elements:[{name:`Account`}],raw:`Account[]`},description:``},baseCurrency:{required:!0,tsType:{name:`string`},description:``},canManageAccounts:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},saveResult:{required:!1,tsType:{name:`union`,raw:`AccountSaveResult | null`,elements:[{name:`union`,raw:`"archived" | "created" | "updated"`,elements:[{name:`literal`,value:`"archived"`},{name:`literal`,value:`"created"`},{name:`literal`,value:`"updated"`}]},{name:`null`}]},description:``,defaultValue:{value:`null`,computed:!1}}}},F.__docgenInfo={description:`账户管理页右上角的「新增账户」；加载画面里也直接显示。`,methods:[],displayName:`AccountCreateButton`},I.__docgenInfo={description:`账户类型筛选：「全部」+ 各账户类型；加载画面里显示「全部」选中的同一排。`,methods:[],displayName:`AccountTypeFilterRow`,props:{onChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(value: AccountTypeFilter) => void`,signature:{arguments:[{type:{name:`union`,raw:`AccountType | "all"`,elements:[{name:`AccountType`},{name:`literal`,value:`"all"`}]},name:`value`}],return:{name:`void`}}},description:``},value:{required:!0,tsType:{name:`union`,raw:`AccountType | "all"`,elements:[{name:`AccountType`},{name:`literal`,value:`"all"`}]},description:``}}}})),K,q,J,Y,X,Z,Q,$;t((()=>{G(),K={title:`Templates/Accounts/AccountsTemplate`,component:P,args:{accounts:[{id:`00000000-0000-4000-8000-000000000001`,name:`三菱UFJ银行`,type:`bank`,currency:`JPY`,initial_balance:1e5,current_balance:85e3,ledger_rate:1,sort_order:1,created_at:`2026-01-01T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-1`,user_id:`user-1`,kind:`member`,placeholder_id:null,display_name:`本地开发用户`,email:`local1@example.test`,display_color:`sky`,role:`owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000002`,name:`PayPay`,type:`e_money`,currency:`JPY`,initial_balance:0,current_balance:3200,ledger_rate:1,sort_order:2,created_at:`2026-01-02T00:00:00.000Z`,has_transactions:!1,holders:[]}],baseCurrency:`JPY`}},q={name:`账户页面`},J={name:`无账户`,args:{accounts:[]}},Y={name:`保存成功反馈`,args:{saveResult:`updated`}},X={name:`新增成功反馈`,args:{saveResult:`created`}},Z={name:`删除成功反馈`,args:{saveResult:`archived`}},Q={name:`多持有人多账户`,args:{accounts:[{id:`00000000-0000-4000-8000-000000000001`,name:`三菱UFJ银行`,type:`bank`,currency:`JPY`,initial_balance:1e5,current_balance:85e3,ledger_rate:1,sort_order:1,created_at:`2026-01-01T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-1`,user_id:`user-1`,kind:`member`,placeholder_id:null,display_name:`本地开发用户`,email:`local1@example.test`,display_color:`sky`,role:`co_owner`,share_ratio:null},{id:`holder-2`,user_id:`user-2`,kind:`member`,placeholder_id:null,display_name:`本地开发用户2`,email:`local2@example.test`,display_color:`sakura`,role:`co_owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000002`,name:`楽天カード`,type:`credit_card`,currency:`JPY`,initial_balance:0,current_balance:-12500,ledger_rate:1,sort_order:2,created_at:`2026-01-02T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-3`,user_id:`user-2`,kind:`member`,placeholder_id:null,display_name:`本地开发用户2`,email:`local2@example.test`,display_color:`sakura`,role:`owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000003`,name:`PayPay`,type:`e_money`,currency:`JPY`,initial_balance:0,current_balance:3200,ledger_rate:1,sort_order:3,created_at:`2026-01-03T00:00:00.000Z`,has_transactions:!1,holders:[]}]}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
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