import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-uvHTT8D_.js";import{n as o,t as s}from"./Box-CW5QqM7g.js";import{n as ee,t as c}from"./TextField-40jKc8BI.js";import{n as l,t as te}from"./Button-WJaPWHHH.js";import{n as u,t as d}from"./theme-C-owOh9L.js";import{a as f,l as p}from"./paths-u_JkRb7i.js";import{R as ne,h as m,i as re,m as ie,o as h,z as ae}from"./iframe-_fvjgqv0.js";import{n as oe,t as g}from"./Stack-CedAN9w3.js";import{t as se}from"./KuraItemIcon-DGN1H27E.js";import{t as ce}from"./icons-DX3y4d2p.js";import{n as le,t as ue}from"./link-Du4AGLbo.js";import{n as _,t as de}from"./SectionCard-C8Sffp_q.js";import{n as fe,t as pe}from"./SearchRounded-BgJEK_j8.js";import{n as me,t as he}from"./InputAdornment-DCdT7-xN.js";import{n as ge,t as v}from"./Collapse-CkzxcN8J.js";import{n as _e,t as ve}from"./InlineHint-D8mjWtlI.js";import{n as y,t as ye}from"./CreateButton-CkT6aD_J.js";import{n as b,r as be,t as xe}from"./SettingsPageLayout-Dxqya94N.js";import{n as x,t as Se}from"./TuneRounded-QeoDuN8j.js";import{n as Ce,t as S}from"./merchantPresetMessages-C2NoRgKD.js";import{i as C,n as we,r as w,t as Te}from"./merchantText-BV9zvztv.js";import{n as T,t as Ee}from"./MerchantAddSheet-S1bE1KTK.js";import{i as E,r as D,t as De}from"./merchants-ZjSEV4Td.js";import{i as O,o as Oe,r as k,t as A}from"./merchant-CZRvmuKW.js";import{n as ke,t as Ae}from"./MerchantList-DpdZcu-R.js";import{n as je,t as Me}from"./merchantPresets-B9OOugor.js";import{n as j,t as Ne}from"./MerchantPresetLauncher-DvT7Xcku.js";import{i as Pe,r as Fe}from"./MerchantTagIconField-BVp4whm0.js";import{n as M,t as N}from"./MerchantTagManager-ANgt9VCG.js";import{n as Ie,t as P}from"./useClearQueryParam-B-O19kH_.js";import{n as F,t as Le}from"./MerchantDisplayNameFeedback-C4HKEB_q.js";function Re(e){let t=(0,I.useRef)(new Set),n=(0,I.useRef)(0),[r,i]=(0,I.useState)(L);return{action:(0,I.useCallback)(async r=>{let a=r.get(`merchantId`),o=typeof a==`string`&&a.length>0?a:ze;if(t.current.has(o))return;let s=n.current+1;n.current=s,t.current.add(o),i({});try{let t=await e(L,r);n.current===s&&i(t)}finally{t.current.delete(o)}},[e]),state:r}}var I,L,ze,Be=t((()=>{I=e(n()),L={},ze=`__unknown_merchant__`}));function Ve({loadPresetsAction:e,addPresetsAction:t,presetAddedCount:n=0,archiveAction:r,canManageMerchants:a=!0,createAction:s,keyword:c,ledgerId:te,merchants:u,saveResult:f=null,setPreferredMerchantAliasAction:ne,selectedTag:m,tagFilterError:h,tags:g,reorderAction:ce,reorderMerchantsAction:ue,untaggedCount:_=0,untaggedSelected:fe=!1,updateAction:he}){let v={icon:Fe,id:Oe,merchant_count:_,name:C.untaggedCategory,sort_order:g.length},_e=g.length>0||_>0?[...g,v]:g,y=fe?v:m,[b,x]=(0,z.useState)(null),S=Re(ne),Te=Ie(`result`,`count`),[T,E]=(0,z.useState)(f!==null);function D(){E(!1),Te()}function De(e){return T&&D(),S.action(e)}let[O,k]=(0,z.useState)(`filter`),[A,ke]=(0,z.useState)(!1),[je,Me]=(0,z.useState)(!1),j=O===`management`&&a,Pe=u.length>0,M=c.trim(),P=M.length>0,F=P?`${p.merchants}?q=${encodeURIComponent(M)}`:p.merchants;function I(){if(j){k(`closing`);return}ke(!0),k(`management`)}return(0,R.jsxs)(R.Fragment,{children:[(0,R.jsxs)(xe,{action:a?(0,R.jsx)(ye,{onClick:()=>x(`sheet`),size:`small`,sx:be,children:C.create}):null,back:{href:p.settings,label:w.backToSettings},subtitle:w.subtitle,title:w.title,children:[Pe||P||y||h?(0,R.jsxs)(de,{component:`form`,sx:{borderRadius:`${d.radius.full}px`,p:0},children:[y?(0,R.jsx)(`input`,{name:`tagId`,type:`hidden`,value:y.id}):null,(0,R.jsx)(ee,{defaultValue:c,fullWidth:!0,name:`q`,placeholder:`搜索商家名称`,size:`small`,slotProps:{htmlInput:{"aria-label":`搜索商家`},input:{startAdornment:(0,R.jsx)(me,{position:`start`,children:(0,R.jsx)(pe,{color:`action`})})}},sx:{"& .MuiOutlinedInput-notchedOutline":{border:0},"& .MuiOutlinedInput-root":{borderRadius:`${d.radius.full}px`,px:.75}}})]}):null,(0,R.jsxs)(de,{sx:{p:{xs:1.5,sm:2}},children:[(0,R.jsxs)(oe,{direction:`row`,sx:{alignItems:`center`,justifyContent:`space-between`,mb:1.5},children:[(0,R.jsx)(i,{component:`h2`,sx:{fontWeight:800},variant:`h6`,children:C.categoryManagement}),a?(0,R.jsx)(l,{"aria-expanded":j,disabled:je||O===`closing`,onClick:I,size:`small`,startIcon:j?void 0:(0,R.jsx)(Se,{fontSize:`small`}),sx:{borderRadius:`${d.radius.full}px`,minHeight:e=>e.spacing(4.5),py:.5},variant:`outlined`,children:j?C.managementDone:C.manageTags}):null]}),(0,R.jsx)(ge,{in:!j,timeout:d.motion.collapse,children:(0,R.jsxs)(o,{"aria-hidden":j,inert:j,children:[(0,R.jsx)(N,{keyword:c,selectedTagId:y?.id,tags:_e}),(0,R.jsxs)(oe,{direction:`row`,spacing:1,sx:{alignItems:`center`,justifyContent:y?`space-between`:`flex-start`,minHeight:22,mt:1.5},children:[y?(0,R.jsxs)(i,{variant:`body2`,children:[`当前筛选：`,(0,R.jsx)(se,{fallback:`tag-default`,name:y.icon}),` `,y.name,` · `,u.length,` 个商家`]}):g.length>0?(0,R.jsx)(ve,{variant:`plain`,children:C.categoryFilterHint}):null,y?(0,R.jsx)(l,{component:le,href:F,size:`small`,sx:{minHeight:0,py:0},children:`清除筛选`}):null]})]})}),h?(0,R.jsx)(ae,{action:(0,R.jsx)(l,{color:`inherit`,component:le,href:F,size:`small`,children:`清除筛选`}),severity:`warning`,sx:{mt:1.5},children:h}):null,a||A?(0,R.jsx)(ge,{in:j,onExit:()=>k(`closing`),onExited:()=>k(`filter`),timeout:d.motion.collapse,children:(0,R.jsx)(o,{"aria-hidden":!j,"data-testid":`merchant-tag-management-panel`,inert:!j,children:(0,R.jsx)(N,{active:j,archiveAction:r,createAction:s,mode:`management`,onPendingChange:Me,reorderAction:ce,tags:g,updateAction:he})})}):null]}),(0,R.jsx)(o,{sx:e=>({mt:{xs:`${e.spacing(1.5)} !important`,sm:`${e.spacing(2)} !important`}}),children:(0,R.jsx)(Ae,{canManageMerchants:a,onCreate:()=>x(`sheet`),keyword:c,ledgerId:te,merchants:u,reorderAction:ue,setPreferredAliasAction:De,tagFiltered:!!y||!!h})})]}),(0,R.jsx)(Ee,{open:b===`sheet`&&a,onClose:()=>x(null),onPreset:()=>x(`preset`)}),b===`preset`&&a&&e&&t?(0,R.jsx)(Ne,{action:t,loadAction:e,onClose:()=>x(null)}):null,(0,R.jsx)(Le,{state:S.state}),(0,R.jsx)(ie,{bottomOffset:re.feedbackBottomOffset,onClose:D,open:T,title:f===`presets-added`?Ce.success(n):f===`archived`?C.archiveSuccess:f===`merged`?we.success:C.saveSuccess})]})}var R,z,He=t((()=>{R=r(),fe(),x(),ne(),s(),te(),v(),he(),g(),c(),a(),ue(),z=e(n()),y(),Te(),S(),Pe(),A(),T(),j(),f(),_e(),m(),_(),F(),ke(),M(),h(),b(),P(),u(),Be(),ce(),Ve.__docgenInfo={description:``,methods:[],displayName:`MerchantsTemplate`,props:{loadPresetsAction:{required:!1,tsType:{name:`MerchantPresetLoadAction`},description:``},addPresetsAction:{required:!1,tsType:{name:`MerchantStateAction`},description:``},presetAddedCount:{required:!1,tsType:{name:`number`},description:``,defaultValue:{value:`0`,computed:!1}},archiveAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``},canManageMerchants:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},createAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``},keyword:{required:!0,tsType:{name:`string`},description:``},ledgerId:{required:!0,tsType:{name:`string`},description:``},merchants:{required:!0,tsType:{name:`Array`,elements:[{name:`Merchant`}],raw:`Merchant[]`},description:``},setPreferredMerchantAliasAction:{required:!0,tsType:{name:`MerchantStateAction`},description:``},saveResult:{required:!1,tsType:{name:`union`,raw:`| "archived"
| "created"
| "merged"
| "updated"
| "presets-added"
| null`,elements:[{name:`literal`,value:`"archived"`},{name:`literal`,value:`"created"`},{name:`literal`,value:`"merged"`},{name:`literal`,value:`"updated"`},{name:`literal`,value:`"presets-added"`},{name:`null`}]},description:``,defaultValue:{value:`null`,computed:!1}},selectedTag:{required:!0,tsType:{name:`union`,raw:`MerchantTag | null`,elements:[{name:`MerchantTag`},{name:`null`}]},description:``},tagFilterError:{required:!0,tsType:{name:`union`,raw:`string | null`,elements:[{name:`string`},{name:`null`}]},description:``},tags:{required:!0,tsType:{name:`Array`,elements:[{name:`MerchantTag`}],raw:`MerchantTag[]`},description:``},untaggedCount:{required:!1,tsType:{name:`number`},description:`没有任何分类的商家数，筛选里显示为「其他」（#1250）。`,defaultValue:{value:`0`,computed:!1}},untaggedSelected:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`false`,computed:!1}},reorderMerchantsAction:{required:!1,tsType:{name:`MerchantReorderAction`},description:``},reorderAction:{required:!0,tsType:{name:`MerchantTagReorderAction`},description:``},updateAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``}}}})),Ue,We,B,Ge,V,H,Ke,U,W,G,K,q,J,Y,X,Z,Q,$,qe;t((()=>{E(),A(),je(),He(),{userEvent:Ue,within:We}=__STORYBOOK_MODULE_TEST__,B=async()=>({}),Ge=async()=>({}),V=[{icon:`supermarket`,id:`00000000-0000-4000-8000-000000002001`,merchant_count:1,name:`超市`,sort_order:0},{icon:`parcel`,id:`00000000-0000-4000-8000-000000002002`,merchant_count:1,name:`电商`,sort_order:1},{icon:`dining`,id:`00000000-0000-4000-8000-000000002003`,merchant_count:4,name:`餐饮`,sort_order:2},{icon:`furniture`,id:`00000000-0000-4000-8000-000000002004`,merchant_count:3,name:`家居`,sort_order:3},{icon:`toiletries`,id:`00000000-0000-4000-8000-000000002005`,merchant_count:5,name:`日用`,sort_order:4}],H=[D({aliases:[De({is_preferred:!0})],display_name:`来福`,note:`常去的超市`,tags:[V[0]]}),D({display_name:`Amazon`,id:`00000000-0000-4000-8000-000000001002`,name:`Amazon`,website_url:`https://www.amazon.co.jp`,tags:[V[1]]})],Ke={title:`Templates/Merchants/MerchantsTemplate`,component:Ve,args:{loadPresetsAction:async()=>({options:Me()}),addPresetsAction:async()=>({}),setPreferredMerchantAliasAction:async()=>({success:`显示名切换成功`}),archiveAction:B,createAction:B,keyword:``,ledgerId:`ledger-1`,merchants:H,selectedTag:null,reorderAction:Ge,tagFilterError:null,tags:V,updateAction:B}},U={name:`紧凑区块与商家卡片间距`},W={name:`筛选提示、内缩胶囊与紧凑管理按钮`},G={name:`展开分类管理与宽松行距`,play:async({canvasElement:e})=>{await Ue.click(We(e).getByRole(`button`,{name:`管理分类`}))}},K={args:{merchants:[H[1]],selectedTag:V[1]},name:`已筛选分类`},q={args:{merchants:[D({tags:[]})],untaggedCount:1,untaggedSelected:!0},name:`筛选「其他」（没有分类的商家）`},J={name:`带搜索词`,args:{keyword:`便利`,ledgerId:`ledger-1`}},Y={name:`无商家`,args:{ledgerId:`ledger-1`,merchants:[]}},X={name:`分类筛选已失效`,args:{ledgerId:`ledger-1`,merchants:[],tagFilterError:O[k.merchantTagInvalid]}},Z={name:`编辑保存成功反馈`,args:{saveResult:`updated`}},Q={name:`归档成功反馈`,args:{saveResult:`archived`}},$={args:{saveResult:`presets-added`,presetAddedCount:3}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  name: "紧凑区块与商家卡片间距"
}`,...U.parameters?.docs?.source}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  name: "筛选提示、内缩胶囊与紧凑管理按钮"
}`,...W.parameters?.docs?.source}}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  name: "展开分类管理与宽松行距",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: "管理分类"
    }));
  }
}`,...G.parameters?.docs?.source}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  args: {
    merchants: [merchants[1]],
    selectedTag: tags[1]
  },
  name: "已筛选分类"
}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  args: {
    merchants: [createMerchantRow({
      tags: []
    })],
    untaggedCount: 1,
    untaggedSelected: true
  },
  name: "筛选「其他」（没有分类的商家）"
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  name: "带搜索词",
  args: {
    keyword: "便利",
    ledgerId: "ledger-1"
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  name: "无商家",
  args: {
    ledgerId: "ledger-1",
    merchants: []
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  name: "分类筛选已失效",
  args: {
    ledgerId: "ledger-1",
    merchants: [],
    tagFilterError: merchantErrorMessages[merchantErrorCodes.merchantTagInvalid]
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  name: "编辑保存成功反馈",
  args: {
    saveResult: "updated"
  }
}`,...Z.parameters?.docs?.source}}},Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  name: "归档成功反馈",
  args: {
    saveResult: "archived"
  }
}`,...Q.parameters?.docs?.source}}},$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  args: {
    saveResult: "presets-added",
    presetAddedCount: 3
  }
}`,...$.parameters?.docs?.source}}},qe=[`Default`,`CategoryFilterHint`,`CategoryManagementExpanded`,`CategorySelected`,`UntaggedSelected`,`WithKeyword`,`Empty`,`UnavailableTagFilter`,`SaveSuccess`,`ArchiveSuccess`,`PresetsAdded`]}))();export{Q as ArchiveSuccess,W as CategoryFilterHint,G as CategoryManagementExpanded,K as CategorySelected,U as Default,Y as Empty,$ as PresetsAdded,Z as SaveSuccess,X as UnavailableTagFilter,q as UntaggedSelected,J as WithKeyword,qe as __namedExportsOrder,Ke as default};