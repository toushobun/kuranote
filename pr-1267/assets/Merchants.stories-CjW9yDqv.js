import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-uvHTT8D_.js";import{n as o,t as s}from"./Box-CW5QqM7g.js";import{n as ee,t as c}from"./TextField-BmKJVGDt.js";import{n as l,t as te}from"./Button-WJaPWHHH.js";import{n as u,t as d}from"./theme-WL5z-cgi.js";import{a as f,c as p}from"./paths-C6-vOeWq.js";import{L as ne,R as re,i as ie,m as ae,o as m,p as oe}from"./iframe-DaTwREu-.js";import{n as se,t as h}from"./Stack-CedAN9w3.js";import{t as ce}from"./KuraItemIcon-DGN1H27E.js";import{t as le}from"./icons-DX3y4d2p.js";import{n as ue,t as de}from"./link-Du4AGLbo.js";import{n as g,t as fe}from"./SectionCard-D7M_S0fB.js";import{n as pe,t as me}from"./SearchRounded-BgJEK_j8.js";import{n as he,t as ge}from"./InputAdornment-DCdT7-xN.js";import{n as _e,t as _}from"./Collapse-CkzxcN8J.js";import{n as ve,t as ye}from"./InlineHint-DD7W6fP8.js";import{n as v,t as be}from"./CreateButton-BX0AIOg9.js";import{n as y,r as xe,t as Se}from"./SettingsPageLayout-Bp4l2AW6.js";import{n as b,t as Ce}from"./TuneRounded-QeoDuN8j.js";import{n as we,t as x}from"./merchantPresetMessages-C2NoRgKD.js";import{i as S,n as Te,r as C,t as Ee}from"./merchantText-BV9zvztv.js";import{n as w,t as De}from"./MerchantAddSheet-DX8YzP2J.js";import{i as T,r as E,t as D}from"./merchants-ZjSEV4Td.js";import{i as O,o as Oe,r as k,t as A}from"./merchant-CZRvmuKW.js";import{n as ke,t as Ae}from"./MerchantList-D6EGA3vy.js";import{n as je,t as Me}from"./merchantPresets-B9OOugor.js";import{n as j,t as Ne}from"./MerchantPresetLauncher-BfnARhnr.js";import{i as Pe,r as Fe}from"./MerchantTagIconField-ldOdfHd2.js";import{n as M,t as N}from"./MerchantTagManager-DHNVO0jv.js";import{n as Ie,t as P}from"./useClearQueryParam-DdFyfpEp.js";import{n as F,t as Le}from"./MerchantDisplayNameFeedback-Cpu2S_L6.js";function Re(e){let t=(0,I.useRef)(new Set),n=(0,I.useRef)(0),[r,i]=(0,I.useState)(L);return{action:(0,I.useCallback)(async r=>{let a=r.get(`merchantId`),o=typeof a==`string`&&a.length>0?a:ze;if(t.current.has(o))return;let s=n.current+1;n.current=s,t.current.add(o),i({});try{let t=await e(L,r);n.current===s&&i(t)}finally{t.current.delete(o)}},[e]),state:r}}var I,L,ze,Be=t((()=>{I=e(n()),L={},ze=`__unknown_merchant__`}));function Ve({loadPresetsAction:e,addPresetsAction:t,presetAddedCount:n=0,archiveAction:r,canManageMerchants:a=!0,createAction:s,keyword:c,ledgerId:te,merchants:u,saveResult:f=null,setPreferredMerchantAliasAction:ne,selectedTag:ae,tagFilterError:m,tags:h,reorderAction:le,reorderMerchantsAction:de,untaggedCount:g=0,untaggedSelected:pe=!1,updateAction:ge}){let _={icon:Fe,id:Oe,merchant_count:g,name:S.untaggedCategory,sort_order:h.length},ve=h.length>0||g>0?[...h,_]:h,v=pe?_:ae,[y,b]=(0,z.useState)(null),x=Re(ne),Ee=Ie(`result`,`count`),[w,T]=(0,z.useState)(f!==null);function E(){T(!1),Ee()}function D(e){return w&&E(),x.action(e)}let[O,k]=(0,z.useState)(`filter`),[A,ke]=(0,z.useState)(!1),[je,Me]=(0,z.useState)(!1),j=O===`management`&&a,Pe=u.length>0,M=c.trim(),P=M.length>0,F=P?`${p.merchants}?q=${encodeURIComponent(M)}`:p.merchants;function I(){if(j){k(`closing`);return}ke(!0),k(`management`)}return(0,R.jsxs)(R.Fragment,{children:[(0,R.jsxs)(Se,{action:a?(0,R.jsx)(be,{onClick:()=>b(`sheet`),size:`small`,sx:xe,children:S.create}):null,back:{href:p.settings,label:C.backToSettings},subtitle:C.subtitle,title:C.title,children:[Pe||P||v||m?(0,R.jsxs)(fe,{component:`form`,sx:{borderRadius:`${d.radius.full}px`,p:0},children:[v?(0,R.jsx)(`input`,{name:`tagId`,type:`hidden`,value:v.id}):null,(0,R.jsx)(ee,{defaultValue:c,fullWidth:!0,name:`q`,placeholder:`搜索商家名称`,size:`small`,slotProps:{htmlInput:{"aria-label":`搜索商家`},input:{startAdornment:(0,R.jsx)(he,{position:`start`,children:(0,R.jsx)(me,{color:`action`})})}},sx:{"& .MuiOutlinedInput-notchedOutline":{border:0},"& .MuiOutlinedInput-root":{borderRadius:`${d.radius.full}px`,px:.75}}})]}):null,(0,R.jsxs)(fe,{sx:{p:{xs:1.5,sm:2}},children:[(0,R.jsxs)(se,{direction:`row`,sx:{alignItems:`center`,justifyContent:`space-between`,mb:1.5},children:[(0,R.jsx)(i,{component:`h2`,sx:{fontWeight:800},variant:`h6`,children:S.categoryManagement}),a?(0,R.jsx)(l,{"aria-expanded":j,disabled:je||O===`closing`,onClick:I,size:`small`,startIcon:j?void 0:(0,R.jsx)(Ce,{fontSize:`small`}),sx:{borderRadius:`${d.radius.full}px`,minHeight:e=>e.spacing(4.5),py:.5},variant:`outlined`,children:j?S.managementDone:S.manageTags}):null]}),(0,R.jsx)(_e,{in:!j,timeout:d.motion.collapse,children:(0,R.jsxs)(o,{"aria-hidden":j,inert:j,children:[(0,R.jsx)(N,{keyword:c,selectedTagId:v?.id,tags:ve}),(0,R.jsxs)(se,{direction:`row`,spacing:1,sx:{alignItems:`center`,justifyContent:v?`space-between`:`flex-start`,minHeight:22,mt:1.5},children:[v?(0,R.jsxs)(i,{variant:`body2`,children:[`当前筛选：`,(0,R.jsx)(ce,{fallback:`tag-default`,name:v.icon}),` `,v.name,` · `,u.length,` 个商家`]}):h.length>0?(0,R.jsx)(ye,{variant:`plain`,children:S.categoryFilterHint}):null,v?(0,R.jsx)(l,{component:ue,href:F,size:`small`,sx:{minHeight:0,py:0},children:`清除筛选`}):null]})]})}),m?(0,R.jsx)(re,{action:(0,R.jsx)(l,{color:`inherit`,component:ue,href:F,size:`small`,children:`清除筛选`}),severity:`warning`,sx:{mt:1.5},children:m}):null,a||A?(0,R.jsx)(_e,{in:j,onExit:()=>k(`closing`),onExited:()=>k(`filter`),timeout:d.motion.collapse,children:(0,R.jsx)(o,{"aria-hidden":!j,"data-testid":`merchant-tag-management-panel`,inert:!j,children:(0,R.jsx)(N,{active:j,archiveAction:r,createAction:s,mode:`management`,onPendingChange:Me,reorderAction:le,tags:h,updateAction:ge})})}):null]}),(0,R.jsx)(o,{sx:e=>({mt:{xs:`${e.spacing(1.5)} !important`,sm:`${e.spacing(2)} !important`}}),children:(0,R.jsx)(Ae,{canManageMerchants:a,onCreate:()=>b(`sheet`),keyword:c,ledgerId:te,merchants:u,reorderAction:de,setPreferredAliasAction:D,tagFiltered:!!v||!!m})})]}),(0,R.jsx)(De,{open:y===`sheet`&&a,onClose:()=>b(null),onPreset:()=>b(`preset`)}),y===`preset`&&a&&e&&t?(0,R.jsx)(Ne,{action:t,loadAction:e,onClose:()=>b(null)}):null,(0,R.jsx)(Le,{state:x.state}),(0,R.jsx)(oe,{bottomOffset:ie.feedbackBottomOffset,onClose:E,open:w,title:f===`presets-added`?we.success(n):f===`archived`?S.archiveSuccess:f===`merged`?Te.success:S.saveSuccess})]})}var R,z,He=t((()=>{R=r(),pe(),b(),ne(),s(),te(),_(),ge(),h(),c(),a(),de(),z=e(n()),v(),Ee(),x(),Pe(),A(),w(),j(),f(),ve(),ae(),g(),F(),ke(),M(),m(),y(),P(),u(),Be(),le(),Ve.__docgenInfo={description:``,methods:[],displayName:`MerchantsTemplate`,props:{loadPresetsAction:{required:!1,tsType:{name:`MerchantPresetLoadAction`},description:``},addPresetsAction:{required:!1,tsType:{name:`MerchantStateAction`},description:``},presetAddedCount:{required:!1,tsType:{name:`number`},description:``,defaultValue:{value:`0`,computed:!1}},archiveAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``},canManageMerchants:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`true`,computed:!1}},createAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``},keyword:{required:!0,tsType:{name:`string`},description:``},ledgerId:{required:!0,tsType:{name:`string`},description:``},merchants:{required:!0,tsType:{name:`Array`,elements:[{name:`Merchant`}],raw:`Merchant[]`},description:``},setPreferredMerchantAliasAction:{required:!0,tsType:{name:`MerchantStateAction`},description:``},saveResult:{required:!1,tsType:{name:`union`,raw:`| "archived"
| "created"
| "merged"
| "updated"
| "presets-added"
| null`,elements:[{name:`literal`,value:`"archived"`},{name:`literal`,value:`"created"`},{name:`literal`,value:`"merged"`},{name:`literal`,value:`"updated"`},{name:`literal`,value:`"presets-added"`},{name:`null`}]},description:``,defaultValue:{value:`null`,computed:!1}},selectedTag:{required:!0,tsType:{name:`union`,raw:`MerchantTag | null`,elements:[{name:`MerchantTag`},{name:`null`}]},description:``},tagFilterError:{required:!0,tsType:{name:`union`,raw:`string | null`,elements:[{name:`string`},{name:`null`}]},description:``},tags:{required:!0,tsType:{name:`Array`,elements:[{name:`MerchantTag`}],raw:`MerchantTag[]`},description:``},untaggedCount:{required:!1,tsType:{name:`number`},description:`没有任何分类的商家数，筛选里显示为「其他」（#1250）。`,defaultValue:{value:`0`,computed:!1}},untaggedSelected:{required:!1,tsType:{name:`boolean`},description:``,defaultValue:{value:`false`,computed:!1}},reorderMerchantsAction:{required:!1,tsType:{name:`MerchantReorderAction`},description:``},reorderAction:{required:!0,tsType:{name:`MerchantTagReorderAction`},description:``},updateAction:{required:!0,tsType:{name:`MerchantTagStateAction`},description:``}}}})),Ue,We,B,Ge,V,H,Ke,U,W,G,K,q,J,Y,X,Z,Q,$,qe;t((()=>{T(),A(),je(),He(),{userEvent:Ue,within:We}=__STORYBOOK_MODULE_TEST__,B=async()=>({}),Ge=async()=>({}),V=[{icon:`supermarket`,id:`00000000-0000-4000-8000-000000002001`,merchant_count:1,name:`超市`,sort_order:0},{icon:`parcel`,id:`00000000-0000-4000-8000-000000002002`,merchant_count:1,name:`电商`,sort_order:1},{icon:`dining`,id:`00000000-0000-4000-8000-000000002003`,merchant_count:4,name:`餐饮`,sort_order:2},{icon:`furniture`,id:`00000000-0000-4000-8000-000000002004`,merchant_count:3,name:`家居`,sort_order:3},{icon:`toiletries`,id:`00000000-0000-4000-8000-000000002005`,merchant_count:5,name:`日用`,sort_order:4}],H=[E({aliases:[D({is_preferred:!0})],display_name:`来福`,note:`常去的超市`,tags:[V[0]]}),E({display_name:`Amazon`,id:`00000000-0000-4000-8000-000000001002`,name:`Amazon`,website_url:`https://www.amazon.co.jp`,tags:[V[1]]})],Ke={title:`Templates/Merchants/MerchantsTemplate`,component:Ve,args:{loadPresetsAction:async()=>({options:Me()}),addPresetsAction:async()=>({}),setPreferredMerchantAliasAction:async()=>({success:`显示名切换成功`}),archiveAction:B,createAction:B,keyword:``,ledgerId:`ledger-1`,merchants:H,selectedTag:null,reorderAction:Ge,tagFilterError:null,tags:V,updateAction:B}},U={name:`紧凑区块与商家卡片间距`},W={name:`筛选提示、内缩胶囊与紧凑管理按钮`},G={name:`展开分类管理与宽松行距`,play:async({canvasElement:e})=>{await Ue.click(We(e).getByRole(`button`,{name:`管理分类`}))}},K={args:{merchants:[H[1]],selectedTag:V[1]},name:`已筛选分类`},q={args:{merchants:[E({tags:[]})],untaggedCount:1,untaggedSelected:!0},name:`筛选「其他」（没有分类的商家）`},J={name:`带搜索词`,args:{keyword:`便利`,ledgerId:`ledger-1`}},Y={name:`无商家`,args:{ledgerId:`ledger-1`,merchants:[]}},X={name:`分类筛选已失效`,args:{ledgerId:`ledger-1`,merchants:[],tagFilterError:O[k.merchantTagInvalid]}},Z={name:`编辑保存成功反馈`,args:{saveResult:`updated`}},Q={name:`归档成功反馈`,args:{saveResult:`archived`}},$={args:{saveResult:`presets-added`,presetAddedCount:3}},U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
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