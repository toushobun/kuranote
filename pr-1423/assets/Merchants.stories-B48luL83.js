import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-TqkYC-e7.js";import{n as o,t as s}from"./Button-DjOcAAgO.js";import{n as c,t as l}from"./theme-PL5NQzrx.js";import{a as u,p as ee}from"./paths-D0XviWE9.js";import{_ as d,g as te,i as ne,o as f}from"./iframe-DKmxiXm-.js";import{n as p,t as m}from"./Stack-dP4jPzy-.js";import{i as h,n as g,t as _}from"./DataItemCard-B-IEbS9U.js";import{a as re,i as ie,n as v,r as y,s as b,t as x}from"./merchantText-CPDJTHaR.js";import{i as S,n as C,o as ae,r as w}from"./merchants-BDXt0n3N.js";import{n as T,t as E}from"./SearchNoResults-B-ZAsdOD.js";import{i as D,n as O,r as oe,t as se}from"./ListSearchField-ce2x07m2.js";import{n as ce,t as le}from"./ThemedIllustration-DkGx8k-Y.js";import{n as ue,t as de}from"./CreateButton-DcyxpfTM.js";import{n as fe,r as pe,t as me}from"./SettingsPageLayout-DH5TSpUk.js";import{n as he,t as ge}from"./ConfirmDialogProvider-BZkpOZDd.js";import{n as _e,t as ve}from"./merchantPresetMessages-oiPOCfGk.js";import{n as ye,t as be}from"./MerchantAddSheet-BbZTQdI9.js";import{a as xe,r as k,t as Se}from"./merchants-CL__mPDT.js";import{n as Ce,t as we}from"./MerchantRow-un-dM6hz.js";import{n as Te,t as Ee}from"./MerchantGroupList-DpbQIKhL.js";import{n as De,t as Oe}from"./merchantPresets-B9OOugor.js";import{n as ke,t as Ae}from"./MerchantPresetLauncher-D7PCh8LJ.js";import{n as je,t as Me}from"./useClearQueryParam-Cg41RRBp.js";import{i as Ne,n as Pe,o as Fe,r as Ie,s as Le,t as Re}from"./ListBatchDeleteScope-CClbYKDP.js";import{n as ze,t as Be}from"./ListSelectionHeader-D1Vkg6T2.js";function A({canManageMerchants:e,onCreate:t}){return(0,j.jsxs)(p,{spacing:1.5,sx:{alignItems:`center`,px:2,py:{xs:6,sm:8},textAlign:`center`},children:[(0,j.jsx)(le,{alt:y.noneAlt,assetPath:`/assets/kura-merchant-empty/merchant_empty`,sx:{height:`auto`,maxWidth:`100%`,mb:1,width:{xs:320,sm:360}}}),(0,j.jsx)(i,{component:`h2`,variant:`h5`,sx:{fontWeight:900},children:y.noneTitle}),e?(0,j.jsx)(o,{onClick:t,size:`large`,sx:{borderRadius:`${l.radius.full}px`,minHeight:48,minWidth:{xs:240,sm:280},mt:1},variant:`contained`,children:y.createFirst}):(0,j.jsx)(i,{color:`textSecondary`,children:y.noneReadonlyDescription})]})}var j,Ve=t((()=>{j=r(),s(),m(),a(),x(),ce(),c(),A.__docgenInfo={description:`商家管理页的空状态：还没有商家。`,methods:[],displayName:`MerchantEmptyState`,props:{canManageMerchants:{required:!0,tsType:{name:`boolean`},description:``},onCreate:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:``}}}}));function M({canManageMerchants:e,keyword:t,merchants:n}){let r=n.flatMap(e=>{let n=S(C(e),t,e.display_name);return n?[{caption:[e.tags.length>0?e.tags.map(e=>e.name).join(`、`):b.untaggedCategory,n.caption].filter(Boolean).join(` · `),merchant:e}]:[]});return r.length===0?(0,N.jsx)(E,{}):(0,N.jsx)(_,{"data-testid":`merchant-search-results`,disablePadding:!0,sx:{px:g,py:.5},children:r.map(({caption:t,merchant:n})=>(0,N.jsx)(we,{canManageMerchants:e,caption:t,merchant:n},n.id))})}var N,He=t((()=>{N=r(),h(),x(),T(),Ce(),w(),M.__docgenInfo={description:`搜索商家时不分组，平铺命中的商家；小字写分类和命中的别名 / 备注。`,methods:[],displayName:`MerchantSearchResults`,props:{canManageMerchants:{required:!0,tsType:{name:`boolean`},description:``},keyword:{required:!0,tsType:{name:`string`},description:``},merchants:{required:!0,tsType:{name:`Array`,elements:[{name:`Merchant`}],raw:`Merchant[]`},description:``}}}}));function P({loadPresetsAction:e,addPresetsAction:t,presetAddedCount:n=0,archiveAction:r,canManageMerchants:i=!0,createAction:a,deleteMerchantsAction:o,ledgerId:s,merchants:c,saveResult:l=null,tags:u,reorderAction:d,reorderMerchantsAction:f,updateAction:p}){let[m,h]=(0,I.useState)(null),[g,_]=(0,I.useState)(``),y=(0,I.useDeferredValue)(g),x=ae(y).length>0,S=je(`result`,`count`),[C,w]=(0,I.useState)(l!==null);function T(){w(!1),S()}let E=c.length>0,D=Ne({deleteAction:i?o:void 0,messages:v}),{selection:O}=D;return(0,F.jsxs)(F.Fragment,{children:[(0,F.jsxs)(me,{action:i?(0,F.jsx)(de,{onClick:()=>h(`sheet`),size:`small`,sx:pe,children:b.create}):null,back:{href:ee.settings,label:re.backToSettings},header:O.active?(0,F.jsx)(Be,{selection:O,unit:v.unit}):void 0,stickyHeader:!0,title:re.title,toolbar:E?(0,F.jsx)(se,{ariaLabel:b.searchAriaLabel,onChange:_,placeholder:b.searchPlaceholder,trailing:D.enabled&&!O.active?(0,F.jsx)(oe,{onClick:()=>O.enter()}):null,value:g}):null,children:[E?null:(0,F.jsx)(A,{canManageMerchants:i,onCreate:()=>h(`sheet`)}),(0,F.jsx)(Re,{batchDelete:D,children:x?(0,F.jsx)(M,{canManageMerchants:i,keyword:y,merchants:c}):E||i&&u.length>0?(0,F.jsx)(Ee,{archiveTagAction:r,canManageMerchants:i,createTagAction:a,ledgerId:s,merchants:c,reorderMerchantsAction:f,reorderTagsAction:d,tags:u,updateTagAction:p}):null})]}),(0,F.jsx)(be,{open:m===`sheet`&&i,onClose:()=>h(null),onPreset:()=>h(`preset`)}),m===`preset`&&i&&e&&t?(0,F.jsx)(Ae,{action:t,loadAction:e,onClose:()=>h(null)}):null,(0,F.jsx)(Fe,{batchDelete:D,unit:v.unit}),(0,F.jsx)(te,{bottomOffset:ne.feedbackBottomOffset,onClose:T,open:C,title:l===`presets-added`?_e.success(n):l===`archived`?b.archiveSuccess:l===`merged`?ie.success:b.saveSuccess})]})}var F,I,Ue=t((()=>{F=r(),I=e(n()),ue(),x(),ve(),u(),O(),d(),Le(),D(),ze(),Ie(),Pe(),ye(),Ve(),Te(),ke(),He(),f(),fe(),Me(),w(),P.__docgenInfo={description:``,methods:[],displayName:`MerchantsTemplate`,props:{loadPresetsAction:{required:!1,tsType:{name:`MerchantPresetLoadAction`},description:``},addPresetsAction:{required:!1,tsType:{name:`MerchantStateAction`},description:``},presetAddedCount:{required:!1,tsType:{name:`number`},description:``,defaultValue:{value:`0`,computed:!1}},archiveAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``},canManageMerchants:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},createAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``},deleteMerchantsAction:{required:!1,tsType:{name:`BatchArchiveAction`},description:`多选删除商家（#1327）。`},ledgerId:{required:!0,tsType:{name:`string`},description:``},merchants:{required:!0,tsType:{name:`Array`,elements:[{name:`Merchant`}],raw:`Merchant[]`},description:``},saveResult:{required:!1,tsType:{name:`union`,raw:`| "archived"
| "created"
| "merged"
| "updated"
| "presets-added"
| null`,elements:[{name:`literal`,value:`"archived"`},{name:`literal`,value:`"created"`},{name:`literal`,value:`"merged"`},{name:`literal`,value:`"updated"`},{name:`literal`,value:`"presets-added"`},{name:`null`}]},description:``,defaultValue:{value:`null`,computed:!1}},tags:{required:!0,tsType:{name:`Array`,elements:[{name:`MerchantTag`}],raw:`MerchantTag[]`},description:``},reorderMerchantsAction:{required:!1,tsType:{name:`MerchantReorderAction`},description:``},reorderAction:{required:!0,tsType:{name:`MerchantTagReorderAction`},description:``},updateAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``}}}})),L,R,z,B,V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{L=r(),xe(),he(),De(),Ue(),{expect:R,userEvent:z,within:B}=__STORYBOOK_MODULE_TEST__,V=async()=>({}),H=async()=>({}),U=[{icon:`supermarket`,id:`00000000-0000-4000-8000-000000002001`,merchant_count:1,name:`超市`,sort_order:0},{icon:`parcel`,id:`00000000-0000-4000-8000-000000002002`,merchant_count:1,name:`电商`,sort_order:1},{icon:`dining`,id:`00000000-0000-4000-8000-000000002003`,merchant_count:4,name:`餐饮`,sort_order:2},{icon:`furniture`,id:`00000000-0000-4000-8000-000000002004`,merchant_count:3,name:`家居`,sort_order:3},{icon:`toiletries`,id:`00000000-0000-4000-8000-000000002005`,merchant_count:5,name:`日用`,sort_order:4}],W={title:`Templates/Merchants/MerchantsTemplate`,component:P,decorators:[e=>(0,L.jsx)(ge,{children:(0,L.jsx)(e,{})})],args:{loadPresetsAction:async()=>({options:Oe()}),addPresetsAction:async()=>({}),archiveAction:V,createAction:V,deleteMerchantsAction:async e=>({successKey:`story`,summary:{deletedCount:e.length,skippedCount:0}}),ledgerId:`ledger-1`,merchants:[k({aliases:[Se({is_preferred:!0})],display_name:`来福`,note:`常去的超市`,tags:[U[0]]}),k({display_name:`Amazon`,id:`00000000-0000-4000-8000-000000001002`,name:`Amazon`,website_url:`https://www.amazon.co.jp`,tags:[U[1]]})],reorderAction:H,tags:U,updateAction:V}},G={name:`按分类分组`},K={name:`多选：点「选择」后勾选商家`,play:async({canvasElement:e})=>{let t=B(e);await z.click(t.getByRole(`button`,{name:`选择`})),await z.click(t.getByRole(`button`,{name:/超市/})),await z.click(await t.findByRole(`checkbox`,{name:/来福/})),await R(t.getByText(`已选 1 个商家`)).toBeInTheDocument()}},q={name:`搜索别名`,play:async({canvasElement:e})=>{await z.type(B(e).getByLabelText(`搜索商家`),`来福`)}},J={name:`搜索无结果`,play:async({canvasElement:e})=>{await z.type(B(e).getByLabelText(`搜索商家`),`不存在`)}},Y={name:`无商家`,args:{merchants:[]}},X={name:`编辑保存成功反馈`,args:{saveResult:`updated`}},Z={name:`归档成功反馈`,args:{saveResult:`archived`}},Q={args:{saveResult:`presets-added`,presetAddedCount:3}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "按分类分组"
}`,...G.parameters?.docs?.source}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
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
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  name: "搜索别名",
  play: async ({
    canvasElement
  }) => {
    await userEvent.type(within(canvasElement).getByLabelText("搜索商家"), "来福");
  }
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "搜索无结果",
  play: async ({
    canvasElement
  }) => {
    await userEvent.type(within(canvasElement).getByLabelText("搜索商家"), "不存在");
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "无商家",
  args: {
    merchants: []
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "编辑保存成功反馈",
  args: {
    saveResult: "updated"
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "归档成功反馈",
  args: {
    saveResult: "archived"
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  args: {
    saveResult: "presets-added",
    presetAddedCount: 3
  }
}`,...Q.parameters?.docs?.source}}},$=[`Default`,`Selecting`,`Searching`,`SearchEmpty`,`Empty`,`SaveSuccess`,`ArchiveSuccess`,`PresetsAdded`]}))();export{Z as ArchiveSuccess,G as Default,Y as Empty,Q as PresetsAdded,X as SaveSuccess,J as SearchEmpty,q as Searching,K as Selecting,$ as __namedExportsOrder,W as default};