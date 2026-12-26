import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-TqkYC-e7.js";import{n as o,t as s}from"./Button-DjOcAAgO.js";import{n as c,t as l}from"./theme-PL5NQzrx.js";import{a as u,p as ee}from"./paths-CZ1IQVNn.js";import{_ as d,g as te,i as ne,o as f}from"./iframe-CJ73RK-y.js";import{n as p,t as m}from"./Stack-dP4jPzy-.js";import{i as h,t as g}from"./DataItemCard-B-IEbS9U.js";import{a as _,i as re,n as v,r as y,s as b,t as x}from"./merchantText-Djby1i85.js";import{i as S,n as C,o as ie,r as w}from"./merchants-XeHQ0q6E.js";import{r as T,t as E}from"./listRowInset-Db384lxR.js";import{n as D,t as O}from"./SearchNoResults-Czlwmudp.js";import{i as k,n as ae,r as oe,t as se}from"./ListSearchField-DAmaRhRW.js";import{n as ce,t as le}from"./ThemedIllustration-CIO1HX7x.js";import{n as ue,t as de}from"./CreateButton-DU9Q90JS.js";import{n as fe,r as pe,t as me}from"./SettingsPageLayout-MbaDR7ZK.js";import{n as he,t as ge}from"./ConfirmDialogProvider-CTsd2UGJ.js";import{n as _e,t as ve}from"./merchantPresetMessages-oiPOCfGk.js";import{n as ye,t as be}from"./MerchantAddSheet-CeUttACE.js";import{a as xe,r as A,t as Se}from"./merchants-CL__mPDT.js";import{n as Ce,t as we}from"./MerchantRow-BwjTl-Kp.js";import{n as Te,t as Ee}from"./MerchantGroupList-Dj1we1EQ.js";import{n as De,t as Oe}from"./merchantPresets-DIqUGUex.js";import{n as ke,t as Ae}from"./MerchantPresetLauncher-_tCs5407.js";import{n as je,t as Me}from"./useClearQueryParam-Cg41RRBp.js";import{i as Ne,n as Pe,o as Fe,r as Ie,s as Le,t as Re}from"./ListBatchDeleteScope-CbVboQ5U.js";import{n as ze,t as Be}from"./ListSelectionHeader-CPTbsxdy.js";function j({canManageMerchants:e,onCreate:t}){return(0,M.jsxs)(p,{spacing:1.5,sx:{alignItems:`center`,px:2,py:{xs:6,sm:8},textAlign:`center`},children:[(0,M.jsx)(le,{alt:y.noneAlt,assetPath:`/assets/kura-merchant-empty/merchant_empty`,sx:{height:`auto`,maxWidth:`100%`,mb:1,width:{xs:320,sm:360}}}),(0,M.jsx)(i,{component:`h2`,variant:`h5`,sx:{fontWeight:900},children:y.noneTitle}),e?(0,M.jsx)(o,{onClick:t,size:`large`,sx:{borderRadius:`${l.radius.full}px`,minHeight:48,minWidth:{xs:240,sm:280},mt:1},variant:`contained`,children:y.createFirst}):(0,M.jsx)(i,{color:`textSecondary`,children:y.noneReadonlyDescription})]})}var M,Ve=t((()=>{M=r(),s(),m(),a(),x(),ce(),c(),j.__docgenInfo={description:`商家管理页的空状态：还没有商家。`,methods:[],displayName:`MerchantEmptyState`,props:{canManageMerchants:{required:!0,tsType:{name:`boolean`},description:``},onCreate:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:``}}}}));function N({canManageMerchants:e,keyword:t,merchants:n}){let r=n.flatMap(e=>{let n=S(C(e),t,e.display_name);return n?[{caption:[e.tags.length>0?e.tags.map(e=>e.name).join(`、`):b.untaggedCategory,n.caption].filter(Boolean).join(` · `),merchant:e}]:[]});return r.length===0?(0,P.jsx)(O,{}):(0,P.jsx)(g,{"data-testid":`merchant-search-results`,disablePadding:!0,sx:[{py:.5},E],children:r.map(({caption:t,merchant:n})=>(0,P.jsx)(we,{canManageMerchants:e,caption:t,merchant:n},n.id))})}var P,He=t((()=>{P=r(),h(),T(),x(),D(),Ce(),w(),N.__docgenInfo={description:`搜索商家时不分组，平铺命中的商家；小字写分类和命中的别名 / 备注。`,methods:[],displayName:`MerchantSearchResults`,props:{canManageMerchants:{required:!0,tsType:{name:`boolean`},description:``},keyword:{required:!0,tsType:{name:`string`},description:``},merchants:{required:!0,tsType:{name:`Array`,elements:[{name:`Merchant`}],raw:`Merchant[]`},description:``}}}}));function F({loadPresetsAction:e,addPresetsAction:t,presetAddedCount:n=0,archiveAction:r,canManageMerchants:i=!0,createAction:a,deleteMerchantsAction:o,ledgerId:s,merchants:c,saveResult:l=null,tags:u,reorderAction:d,reorderMerchantsAction:f,updateAction:p}){let[m,h]=(0,L.useState)(null),[g,y]=(0,L.useState)(``),x=(0,L.useDeferredValue)(g),S=ie(x).length>0,C=je(`result`,`count`),[w,T]=(0,L.useState)(l!==null);function E(){T(!1),C()}let D=c.length>0,O=Ne({deleteAction:i?o:void 0,messages:v}),{selection:k}=O;return(0,I.jsxs)(I.Fragment,{children:[(0,I.jsxs)(me,{action:i?(0,I.jsx)(de,{onClick:()=>h(`sheet`),size:`small`,sx:pe,children:b.create}):null,back:{href:ee.settings,label:_.backToSettings},header:k.active?(0,I.jsx)(Be,{selection:k,unit:v.unit}):void 0,stickyHeader:!0,title:_.title,toolbar:D?(0,I.jsx)(se,{ariaLabel:b.searchAriaLabel,onChange:y,placeholder:b.searchPlaceholder,trailing:O.enabled&&!k.active?(0,I.jsx)(oe,{onClick:()=>k.enter()}):null,value:g}):null,children:[D?null:(0,I.jsx)(j,{canManageMerchants:i,onCreate:()=>h(`sheet`)}),(0,I.jsx)(Re,{batchDelete:O,children:S?(0,I.jsx)(N,{canManageMerchants:i,keyword:x,merchants:c}):D||i&&u.length>0?(0,I.jsx)(Ee,{archiveTagAction:r,canManageMerchants:i,createTagAction:a,ledgerId:s,merchants:c,reorderMerchantsAction:f,reorderTagsAction:d,tags:u,updateTagAction:p}):null})]}),(0,I.jsx)(be,{open:m===`sheet`&&i,onClose:()=>h(null),onPreset:()=>h(`preset`)}),m===`preset`&&i&&e&&t?(0,I.jsx)(Ae,{action:t,loadAction:e,onClose:()=>h(null)}):null,(0,I.jsx)(Fe,{batchDelete:O,unit:v.unit}),(0,I.jsx)(te,{bottomOffset:ne.feedbackBottomOffset,onClose:E,open:w,title:l===`presets-added`?_e.success(n):l===`archived`?b.archiveSuccess:l===`merged`?re.success:b.saveSuccess})]})}var I,L,Ue=t((()=>{I=r(),L=e(n()),ue(),x(),ve(),u(),ae(),d(),Le(),k(),ze(),Ie(),Pe(),ye(),Ve(),Te(),ke(),He(),f(),fe(),Me(),w(),F.__docgenInfo={description:``,methods:[],displayName:`MerchantsTemplate`,props:{loadPresetsAction:{required:!1,tsType:{name:`MerchantPresetLoadAction`},description:``},addPresetsAction:{required:!1,tsType:{name:`MerchantStateAction`},description:``},presetAddedCount:{required:!1,tsType:{name:`number`},description:``,defaultValue:{value:`0`,computed:!1}},archiveAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``},canManageMerchants:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},createAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``},deleteMerchantsAction:{required:!1,tsType:{name:`BatchArchiveAction`},description:`多选删除商家（#1327）。`},ledgerId:{required:!0,tsType:{name:`string`},description:``},merchants:{required:!0,tsType:{name:`Array`,elements:[{name:`Merchant`}],raw:`Merchant[]`},description:``},saveResult:{required:!1,tsType:{name:`union`,raw:`| "archived"
| "created"
| "merged"
| "updated"
| "presets-added"
| null`,elements:[{name:`literal`,value:`"archived"`},{name:`literal`,value:`"created"`},{name:`literal`,value:`"merged"`},{name:`literal`,value:`"updated"`},{name:`literal`,value:`"presets-added"`},{name:`null`}]},description:``,defaultValue:{value:`null`,computed:!1}},tags:{required:!0,tsType:{name:`Array`,elements:[{name:`MerchantTag`}],raw:`MerchantTag[]`},description:``},reorderMerchantsAction:{required:!1,tsType:{name:`MerchantReorderAction`},description:``},reorderAction:{required:!0,tsType:{name:`MerchantTagReorderAction`},description:``},updateAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``}}}})),R,z,B,V,H,U,W,G,K,q,J,Y,X,Z,Q,$,We;t((()=>{R=r(),xe(),he(),De(),Ue(),{expect:z,userEvent:B,within:V}=__STORYBOOK_MODULE_TEST__,H=async()=>({}),U=async()=>({}),W=[{icon:`supermarket`,id:`00000000-0000-4000-8000-000000002001`,merchant_count:1,name:`超市`,sort_order:0},{icon:`parcel`,id:`00000000-0000-4000-8000-000000002002`,merchant_count:1,name:`电商`,sort_order:1},{icon:`dining`,id:`00000000-0000-4000-8000-000000002003`,merchant_count:4,name:`餐饮`,sort_order:2},{icon:`furniture`,id:`00000000-0000-4000-8000-000000002004`,merchant_count:3,name:`家居`,sort_order:3},{icon:`toiletries`,id:`00000000-0000-4000-8000-000000002005`,merchant_count:5,name:`日用`,sort_order:4}],G={title:`Templates/Merchants/MerchantsTemplate`,component:F,decorators:[e=>(0,R.jsx)(ge,{children:(0,R.jsx)(e,{})})],args:{loadPresetsAction:async()=>({options:Oe()}),addPresetsAction:async()=>({}),archiveAction:H,createAction:H,deleteMerchantsAction:async e=>({successKey:`story`,summary:{deletedCount:e.length,skippedCount:0}}),ledgerId:`ledger-1`,merchants:[A({aliases:[Se({is_preferred:!0})],display_name:`来福`,note:`常去的超市`,tags:[W[0]]}),A({display_name:`Amazon`,id:`00000000-0000-4000-8000-000000001002`,name:`Amazon`,website_url:`https://www.amazon.co.jp`,tags:[W[1]]})],reorderAction:U,tags:W,updateAction:H}},K={name:`按分类分组`},q={name:`多选：点「选择」后勾选商家`,play:async({canvasElement:e})=>{let t=V(e);await B.click(t.getByRole(`button`,{name:`选择`})),await B.click(t.getByRole(`button`,{name:/超市/})),await B.click(await t.findByRole(`checkbox`,{name:/来福/})),await z(t.getByText(`已选 1 个商家`)).toBeInTheDocument()}},J={name:`搜索别名`,play:async({canvasElement:e})=>{await B.type(V(e).getByLabelText(`搜索商家`),`来福`)}},Y={name:`搜索无结果`,play:async({canvasElement:e})=>{await B.type(V(e).getByLabelText(`搜索商家`),`不存在`)}},X={name:`无商家`,args:{merchants:[]}},Z={name:`编辑保存成功反馈`,args:{saveResult:`updated`}},Q={name:`删除成功反馈`,args:{saveResult:`archived`}},$={args:{saveResult:`presets-added`,presetAddedCount:3}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  name: "按分类分组"
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "多选：点「选择」后勾选商家",
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "选择"
    }));
    await userEvent.click(canvas.getByRole("button", {
      name: /超市/
    }));
    await userEvent.click(await canvas.findByRole("checkbox", {
      name: /来福/
    }));
    await expect(canvas.getByText("已选 1 个商家")).toBeInTheDocument();
  }
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "搜索别名",
  play: async ({
    canvasElement
  }) => {
    await userEvent.type(within(canvasElement).getByLabelText("搜索商家"), "来福");
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "搜索无结果",
  play: async ({
    canvasElement
  }) => {
    await userEvent.type(within(canvasElement).getByLabelText("搜索商家"), "不存在");
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "无商家",
  args: {
    merchants: []
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "编辑保存成功反馈",
  args: {
    saveResult: "updated"
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "删除成功反馈",
  args: {
    saveResult: "archived"
  }
}`,...Q.parameters?.docs?.source}}},$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  args: {
    saveResult: "presets-added",
    presetAddedCount: 3
  }
}`,...$.parameters?.docs?.source}}},We=[`Default`,`Selecting`,`Searching`,`SearchEmpty`,`Empty`,`SaveSuccess`,`ArchiveSuccess`,`PresetsAdded`]}))();export{Q as ArchiveSuccess,K as Default,X as Empty,$ as PresetsAdded,Z as SaveSuccess,Y as SearchEmpty,J as Searching,q as Selecting,We as __namedExportsOrder,G as default};