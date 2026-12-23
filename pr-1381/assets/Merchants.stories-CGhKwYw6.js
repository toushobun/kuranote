import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-TqkYC-e7.js";import{n as o,t as s}from"./Button-B9uMw-rm.js";import{n as c,t as l}from"./theme-Czbk_flR.js";import{a as u,d as ee}from"./paths-Dna__iEm.js";import{h as d,i as te,m as ne,o as f}from"./iframe-CIcH-XqQ.js";import{n as p,t as m}from"./Stack-dP4jPzy-.js";import{i as h,n as g,t as _}from"./DataItemCard-BZ9nNf7l.js";import{a as re,i as ie,n as v,r as y,s as b,t as x}from"./merchantText-CPDJTHaR.js";import{i as S,n as C,o as ae,r as w}from"./merchants-BDXt0n3N.js";import{n as T,t as oe}from"./useListSelection-B8Xrxsmx.js";import{n as E,t as D}from"./SearchNoResults-m_taF26S.js";import{i as O,n as se,r as ce,t as le}from"./ListSearchField-FU4fIrzL.js";import{n as ue,t as de}from"./ThemedIllustration-Bvxx-0tX.js";import{n as fe,t as pe}from"./CreateButton-DcEmj-0j.js";import{n as me,r as he,t as ge}from"./SettingsPageLayout-ovcHgk4L.js";import{n as _e,t as ve}from"./ConfirmDialogProvider-D66d_WCv.js";import{n as ye,t as be}from"./merchantPresetMessages-oiPOCfGk.js";import{n as xe,t as Se}from"./MerchantAddSheet-Cn3bJXr8.js";import{a as Ce,r as k,t as we}from"./merchants-CL__mPDT.js";import{n as Te,t as Ee}from"./MerchantRow-BLNwQDiL.js";import{n as De,t as Oe}from"./MerchantGroupList-CTSqCcJg.js";import{n as ke,t as Ae}from"./merchantPresets-B9OOugor.js";import{n as je,t as Me}from"./MerchantPresetLauncher-ByytPXUx.js";import{n as Ne,t as Pe}from"./useClearQueryParam-CUoSEw2q.js";import{a as Fe,i as Ie,n as Le,o as Re,s as ze,t as Be}from"./useListBatchDelete-AST83QrA.js";function A({canManageMerchants:e,onCreate:t}){return(0,j.jsxs)(p,{spacing:1.5,sx:{alignItems:`center`,px:2,py:{xs:6,sm:8},textAlign:`center`},children:[(0,j.jsx)(de,{alt:y.noneAlt,assetPath:`/assets/kura-merchant-empty/merchant_empty`,sx:{height:`auto`,maxWidth:`100%`,mb:1,width:{xs:320,sm:360}}}),(0,j.jsx)(i,{component:`h2`,variant:`h5`,sx:{fontWeight:900},children:y.noneTitle}),e?(0,j.jsx)(o,{onClick:t,size:`large`,sx:{borderRadius:`${l.radius.full}px`,minHeight:48,minWidth:{xs:240,sm:280},mt:1},variant:`contained`,children:y.createFirst}):(0,j.jsx)(i,{color:`textSecondary`,children:y.noneReadonlyDescription})]})}var j,Ve=t((()=>{j=r(),s(),m(),a(),x(),ue(),c(),A.__docgenInfo={description:`商家管理页的空状态：还没有商家。`,methods:[],displayName:`MerchantEmptyState`,props:{canManageMerchants:{required:!0,tsType:{name:`boolean`},description:``},onCreate:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:``}}}}));function M({canManageMerchants:e,keyword:t,merchants:n}){let r=n.flatMap(e=>{let n=S(C(e),t,e.display_name);return n?[{caption:[e.tags.length>0?e.tags.map(e=>e.name).join(`、`):b.untaggedCategory,n.caption].filter(Boolean).join(` · `),merchant:e}]:[]});return r.length===0?(0,N.jsx)(D,{}):(0,N.jsx)(_,{"data-testid":`merchant-search-results`,disablePadding:!0,sx:{px:g,py:.5},children:r.map(({caption:t,merchant:n})=>(0,N.jsx)(Ee,{canManageMerchants:e,caption:t,merchant:n},n.id))})}var N,He=t((()=>{N=r(),h(),x(),E(),Te(),w(),M.__docgenInfo={description:`搜索商家时不分组，平铺命中的商家；小字写分类和命中的别名 / 备注。`,methods:[],displayName:`MerchantSearchResults`,props:{canManageMerchants:{required:!0,tsType:{name:`boolean`},description:``},keyword:{required:!0,tsType:{name:`string`},description:``},merchants:{required:!0,tsType:{name:`Array`,elements:[{name:`Merchant`}],raw:`Merchant[]`},description:``}}}}));function P({loadPresetsAction:e,addPresetsAction:t,presetAddedCount:n=0,archiveAction:r,canManageMerchants:i=!0,createAction:a,deleteMerchantsAction:o,ledgerId:s,merchants:c,saveResult:l=null,tags:u,reorderAction:d,reorderMerchantsAction:f,updateAction:p}){let[m,h]=(0,I.useState)(null),[g,_]=(0,I.useState)(``),y=(0,I.useDeferredValue)(g),x=ae(y).length>0,S=Ne(`result`,`count`),[C,w]=(0,I.useState)(l!==null);function T(){w(!1),S()}let E=c.length>0,D=Le({deleteAction:i?o:void 0,messages:v}),{selection:O}=D;return(0,F.jsxs)(F.Fragment,{children:[(0,F.jsxs)(ge,{action:i?(0,F.jsx)(pe,{onClick:()=>h(`sheet`),size:`small`,sx:he,children:b.create}):null,back:{href:ee.settings,label:re.backToSettings},header:O.active?(0,F.jsx)(Ie,{selection:O,unit:v.unit}):void 0,stickyHeader:!0,title:re.title,toolbar:E?(0,F.jsx)(le,{ariaLabel:b.searchAriaLabel,onChange:_,placeholder:b.searchPlaceholder,trailing:D.enabled&&!O.active?(0,F.jsx)(ce,{onClick:()=>O.enter()}):null,value:g}):null,children:[E?null:(0,F.jsx)(A,{canManageMerchants:i,onCreate:()=>h(`sheet`)}),(0,F.jsx)(oe.Provider,{value:D.enabled?O:null,children:x?(0,F.jsx)(M,{canManageMerchants:i,keyword:y,merchants:c}):E||i&&u.length>0?(0,F.jsx)(Oe,{archiveTagAction:r,canManageMerchants:i,createTagAction:a,ledgerId:s,merchants:c,reorderMerchantsAction:f,reorderTagsAction:d,tags:u,updateTagAction:p}):null})]}),(0,F.jsx)(Se,{open:m===`sheet`&&i,onClose:()=>h(null),onPreset:()=>h(`preset`)}),m===`preset`&&i&&e&&t?(0,F.jsx)(Me,{action:t,loadAction:e,onClose:()=>h(null)}):null,(0,F.jsx)(Re,{batchDelete:D,unit:v.unit}),(0,F.jsx)(ne,{bottomOffset:te.feedbackBottomOffset,onClose:T,open:C,title:l===`presets-added`?ye.success(n):l===`archived`?b.archiveSuccess:l===`merged`?ie.success:b.saveSuccess})]})}var F,I,Ue=t((()=>{F=r(),I=e(n()),fe(),x(),be(),u(),se(),d(),ze(),O(),Fe(),Be(),T(),xe(),Ve(),De(),je(),He(),f(),me(),Pe(),w(),P.__docgenInfo={description:``,methods:[],displayName:`MerchantsTemplate`,props:{loadPresetsAction:{required:!1,tsType:{name:`MerchantPresetLoadAction`},description:``},addPresetsAction:{required:!1,tsType:{name:`MerchantStateAction`},description:``},presetAddedCount:{required:!1,tsType:{name:`number`},description:``,defaultValue:{value:`0`,computed:!1}},archiveAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``},canManageMerchants:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},createAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``},deleteMerchantsAction:{required:!1,tsType:{name:`BatchArchiveAction`},description:`多选删除商家（#1327）。`},ledgerId:{required:!0,tsType:{name:`string`},description:``},merchants:{required:!0,tsType:{name:`Array`,elements:[{name:`Merchant`}],raw:`Merchant[]`},description:``},saveResult:{required:!1,tsType:{name:`union`,raw:`| "archived"
| "created"
| "merged"
| "updated"
| "presets-added"
| null`,elements:[{name:`literal`,value:`"archived"`},{name:`literal`,value:`"created"`},{name:`literal`,value:`"merged"`},{name:`literal`,value:`"updated"`},{name:`literal`,value:`"presets-added"`},{name:`null`}]},description:``,defaultValue:{value:`null`,computed:!1}},tags:{required:!0,tsType:{name:`Array`,elements:[{name:`MerchantTag`}],raw:`MerchantTag[]`},description:``},reorderMerchantsAction:{required:!1,tsType:{name:`MerchantReorderAction`},description:``},reorderAction:{required:!0,tsType:{name:`MerchantTagReorderAction`},description:``},updateAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``}}}})),L,R,z,B,V,H,U,W,G,K,q,J,Y,X,Z,Q,$;t((()=>{L=r(),Ce(),_e(),ke(),Ue(),{expect:R,userEvent:z,within:B}=__STORYBOOK_MODULE_TEST__,V=async()=>({}),H=async()=>({}),U=[{icon:`supermarket`,id:`00000000-0000-4000-8000-000000002001`,merchant_count:1,name:`超市`,sort_order:0},{icon:`parcel`,id:`00000000-0000-4000-8000-000000002002`,merchant_count:1,name:`电商`,sort_order:1},{icon:`dining`,id:`00000000-0000-4000-8000-000000002003`,merchant_count:4,name:`餐饮`,sort_order:2},{icon:`furniture`,id:`00000000-0000-4000-8000-000000002004`,merchant_count:3,name:`家居`,sort_order:3},{icon:`toiletries`,id:`00000000-0000-4000-8000-000000002005`,merchant_count:5,name:`日用`,sort_order:4}],W={title:`Templates/Merchants/MerchantsTemplate`,component:P,decorators:[e=>(0,L.jsx)(ve,{children:(0,L.jsx)(e,{})})],args:{loadPresetsAction:async()=>({options:Ae()}),addPresetsAction:async()=>({}),archiveAction:V,createAction:V,deleteMerchantsAction:async e=>({successKey:`story`,summary:{deletedCount:e.length,skippedCount:0}}),ledgerId:`ledger-1`,merchants:[k({aliases:[we({is_preferred:!0})],display_name:`来福`,note:`常去的超市`,tags:[U[0]]}),k({display_name:`Amazon`,id:`00000000-0000-4000-8000-000000001002`,name:`Amazon`,website_url:`https://www.amazon.co.jp`,tags:[U[1]]})],reorderAction:H,tags:U,updateAction:V}},G={name:`按分类分组`},K={name:`多选：点「选择」后勾选商家`,play:async({canvasElement:e})=>{let t=B(e);await z.click(t.getByRole(`button`,{name:`选择`})),await z.click(t.getByRole(`button`,{name:/超市/})),await z.click(await t.findByRole(`checkbox`,{name:/来福/})),await R(t.getByText(`已选 1 个商家`)).toBeInTheDocument()}},q={name:`搜索别名`,play:async({canvasElement:e})=>{await z.type(B(e).getByLabelText(`搜索商家`),`来福`)}},J={name:`搜索无结果`,play:async({canvasElement:e})=>{await z.type(B(e).getByLabelText(`搜索商家`),`不存在`)}},Y={name:`无商家`,args:{merchants:[]}},X={name:`编辑保存成功反馈`,args:{saveResult:`updated`}},Z={name:`归档成功反馈`,args:{saveResult:`archived`}},Q={args:{saveResult:`presets-added`,presetAddedCount:3}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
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