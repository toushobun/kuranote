import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{a as i,p as a}from"./paths-D0XviWE9.js";import{_ as o,g as s,i as c,o as l}from"./iframe-DYvuZSbb.js";import{n as u,t as d}from"./Chip-BrvpgzUu.js";import{n as f,t as p}from"./Stack-dP4jPzy-.js";import{a as m}from"./account-CULIP-gp.js";import{t as h}from"./accounts-B73scsUN.js";import{i as g,r as _}from"./accountMessages-DMQpKA-k.js";import{n as v,t as y}from"./AccountList-vasl088A.js";import{n as b,t as x}from"./AccountSummaryCard-DNFUBczX.js";import{n as S,t as C}from"./CreateButton-BEwzSv1P.js";import{n as w,r as T,t as E}from"./SettingsPageLayout-B_phU49m.js";import{n as D,t as O}from"./useClearQueryParam-Cg41RRBp.js";function k({accounts:e,baseCurrency:t,canManageAccounts:n=!0,saveResult:r=null}){let[i,o]=(0,P.useState)(`all`),[l,u]=(0,P.useState)(r),[d,p]=(0,P.useState)(r!==null),[m,h]=(0,P.useState)(r),g=D(`result`);r!==m&&(h(r),r!==null&&(u(r),p(!0)));let v=(0,P.useMemo)(()=>i===`all`?e:e.filter(e=>e.type===i),[e,i]),b=i!==`all`&&v.length===0,S=R[l??`updated`];function C(){p(!1),g()}return(0,N.jsxs)(E,{stickyHeader:!0,action:n?(0,N.jsx)(A,{}):null,back:{href:a.settings,label:_.backToSettings},title:_.title,children:[(0,N.jsxs)(f,{spacing:1.35,children:[(0,N.jsx)(x,{accounts:e,baseCurrency:t}),(0,N.jsx)(j,{onChange:o,value:i}),(0,N.jsx)(y,{accounts:v,canManageAccounts:n,emptyDescription:b?`请切换其他账户类型。`:n?void 0:`当前账本还没有可查看的账户。`,emptyTitle:b?`该类型下还没有账户`:void 0})]}),(0,N.jsx)(s,{bottomOffset:c.feedbackBottomOffset,description:S.description,onClose:C,open:d,title:S.title})]})}function A(){return(0,N.jsx)(C,{href:a.accountsNew,size:`small`,sx:T,children:_.create})}function j({onChange:e,value:t}){return(0,N.jsxs)(f,{direction:`row`,spacing:.7,sx:L,children:[(0,N.jsx)(M,{label:_.allTypes,selected:t===`all`,onClick:()=>e?.(`all`)}),m.filter(e=>e.value!==`other`).map(n=>(0,N.jsx)(M,{label:n.label,selected:t===n.value,onClick:()=>e?.(n.value)},n.value))]})}function M({label:e,onClick:t,selected:n}){return(0,N.jsx)(u,{clickable:!0,color:n?`warning`:`default`,label:e,onClick:t,sx:[{fontWeight:800},n?I:F],variant:n?`filled`:`outlined`})}var N,P,F,I,L,R,z=t((()=>{N=r(),d(),p(),P=e(n()),S(),g(),i(),o(),v(),b(),l(),w(),O(),h(),F={"@media (hover: hover)":{"&&.MuiChip-clickable:hover":{bgcolor:`action.hover`}},"@media (hover: none)":{"&&.MuiChip-clickable":{bgcolor:`transparent`}}},I={"@media (hover: hover)":{"&&.MuiChip-clickable:hover":{bgcolor:`warning.main`}},"@media (hover: none)":{"&&.MuiChip-clickable":{bgcolor:`warning.main`}}},L={flexWrap:`nowrap`,mx:-.5,overflowX:`auto`,px:.5,scrollbarWidth:`none`,"&::-webkit-scrollbar":{display:`none`}},R={archived:{description:`账户已删除，历史记录不会被删除。`,title:`删除成功`},created:{title:`新增成功`},updated:{title:`保存成功`}},k.__docgenInfo={description:``,methods:[],displayName:`AccountsTemplate`,props:{accounts:{required:!0,tsType:{name:`Array`,elements:[{name:`Account`}],raw:`Account[]`},description:``},baseCurrency:{required:!0,tsType:{name:`string`},description:``},canManageAccounts:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},saveResult:{required:!1,tsType:{name:`union`,raw:`AccountSaveResult | null`,elements:[{name:`union`,raw:`"archived" | "created" | "updated"`,elements:[{name:`literal`,value:`"archived"`},{name:`literal`,value:`"created"`},{name:`literal`,value:`"updated"`}]},{name:`null`}]},description:``,defaultValue:{value:`null`,computed:!1}}}},A.__docgenInfo={description:`账户管理页右上角的「新增账户」；加载画面里也直接显示。`,methods:[],displayName:`AccountCreateButton`},j.__docgenInfo={description:`账户类型筛选：「全部」+ 各账户类型；加载画面里显示「全部」选中的同一排。`,methods:[],displayName:`AccountTypeFilterRow`,props:{onChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(value: AccountTypeFilter) => void`,signature:{arguments:[{type:{name:`union`,raw:`AccountType | "all"`,elements:[{name:`AccountType`},{name:`literal`,value:`"all"`}]},name:`value`}],return:{name:`void`}}},description:``},value:{required:!0,tsType:{name:`union`,raw:`AccountType | "all"`,elements:[{name:`AccountType`},{name:`literal`,value:`"all"`}]},description:``}}}})),B,V,H,U,W,G,K,q;t((()=>{z(),B={title:`Templates/Accounts/AccountsTemplate`,component:k,args:{accounts:[{id:`00000000-0000-4000-8000-000000000001`,name:`三菱UFJ银行`,type:`bank`,currency:`JPY`,initial_balance:1e5,current_balance:85e3,ledger_rate:1,sort_order:1,created_at:`2026-01-01T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-1`,user_id:`user-1`,kind:`member`,placeholder_id:null,display_name:`本地开发用户`,email:`local1@example.test`,display_color:`sky`,role:`owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000002`,name:`PayPay`,type:`e_money`,currency:`JPY`,initial_balance:0,current_balance:3200,ledger_rate:1,sort_order:2,created_at:`2026-01-02T00:00:00.000Z`,has_transactions:!1,holders:[]}],baseCurrency:`JPY`}},V={name:`账户页面`},H={name:`无账户`,args:{accounts:[]}},U={name:`保存成功反馈`,args:{saveResult:`updated`}},W={name:`新增成功反馈`,args:{saveResult:`created`}},G={name:`删除成功反馈`,args:{saveResult:`archived`}},K={name:`多持有人多账户`,args:{accounts:[{id:`00000000-0000-4000-8000-000000000001`,name:`三菱UFJ银行`,type:`bank`,currency:`JPY`,initial_balance:1e5,current_balance:85e3,ledger_rate:1,sort_order:1,created_at:`2026-01-01T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-1`,user_id:`user-1`,kind:`member`,placeholder_id:null,display_name:`本地开发用户`,email:`local1@example.test`,display_color:`sky`,role:`co_owner`,share_ratio:null},{id:`holder-2`,user_id:`user-2`,kind:`member`,placeholder_id:null,display_name:`本地开发用户2`,email:`local2@example.test`,display_color:`sakura`,role:`co_owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000002`,name:`楽天カード`,type:`credit_card`,currency:`JPY`,initial_balance:0,current_balance:-12500,ledger_rate:1,sort_order:2,created_at:`2026-01-02T00:00:00.000Z`,has_transactions:!1,holders:[{id:`holder-3`,user_id:`user-2`,kind:`member`,placeholder_id:null,display_name:`本地开发用户2`,email:`local2@example.test`,display_color:`sakura`,role:`owner`,share_ratio:null}]},{id:`00000000-0000-4000-8000-000000000003`,name:`PayPay`,type:`e_money`,currency:`JPY`,initial_balance:0,current_balance:3200,ledger_rate:1,sort_order:3,created_at:`2026-01-03T00:00:00.000Z`,has_transactions:!1,holders:[]}]}},V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  name: "账户页面"
}`,...V.parameters?.docs?.source}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: "无账户",
  args: {
    accounts: []
  }
}`,...H.parameters?.docs?.source}}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "保存成功反馈",
  args: {
    saveResult: "updated"
  }
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  name: "新增成功反馈",
  args: {
    saveResult: "created"
  }
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "删除成功反馈",
  args: {
    saveResult: "archived"
  }
}`,...G.parameters?.docs?.source}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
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
}`,...K.parameters?.docs?.source}}},q=[`Default`,`Empty`,`SaveSucceeded`,`CreateSucceeded`,`ArchiveSucceeded`,`MultipleHolders`]}))();export{G as ArchiveSucceeded,W as CreateSucceeded,V as Default,H as Empty,K as MultipleHolders,U as SaveSucceeded,q as __namedExportsOrder,B as default};