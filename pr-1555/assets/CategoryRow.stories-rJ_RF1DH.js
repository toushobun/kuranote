import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Box-CkNDFXJd.js";import{i,n as a,t as o}from"./DataItemCard-BJ0kodpB.js";import{n as s,t as c}from"./CategoryRow-Cn4qOrVa.js";var l,u,d,f,p,m,h,g;e((()=>{l=t(),r(),i(),s(),u={created_at:`2026-01-01T00:00:00.000Z`,icon_name:`noodles`,id:`00000000-0000-4000-8000-000000000103`,name:`外食`,parent_id:`00000000-0000-4000-8000-000000000101`,sort_order:10,type:`expense`},d={title:`Organisms/Categories/CategoryRow`,component:c,decorators:[e=>(0,l.jsx)(n,{sx:{maxWidth:480,p:2},children:(0,l.jsx)(o,{disablePadding:!0,sx:{px:a},children:(0,l.jsx)(e,{})})})],args:{canManageCategories:!0,category:u,detailHref:`/categories/00000000-0000-4000-8000-000000000103`,handleProps:{},onEdit:()=>{}}},f={name:`小分类行`},p={name:`搜索结果（小字写所属大分类）`,args:{caption:`餐饮`,handleProps:void 0}},m={name:`系统分类`,args:{category:{...u,name:`手续费`,system_key:`transfer_fee`}}},h={name:`只读`,args:{canManageCategories:!1}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "小分类行"
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "搜索结果（小字写所属大分类）",
  args: {
    caption: "餐饮",
    handleProps: undefined
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "系统分类",
  args: {
    category: {
      ...category,
      name: "手续费",
      system_key: "transfer_fee"
    }
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "只读",
  args: {
    canManageCategories: false
  }
}`,...h.parameters?.docs?.source}}},g=[`Default`,`SearchResult`,`System`,`ReadOnly`]}))();export{f as Default,h as ReadOnly,p as SearchResult,m as System,g as __namedExportsOrder,d as default};