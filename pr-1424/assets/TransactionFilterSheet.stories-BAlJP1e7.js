import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{i,r as a}from"./transactionStepFlow-CGL5aTv8.js";import{l as o,u as s}from"./transactionFilterUtils-C4r_hv1N.js";import{n as c,t as l}from"./TransactionFilterSheet-o4i4mL3m.js";function u(e,t,n,r){return{iconName:r,id:e,name:t,parentId:n,parentName:n?{food:`饮食`,transport:`交通`}[n]:null,type:`expense`}}function d({initialFilters:e}){let[t,n]=(0,p.useState)(e),[r,i]=(0,p.useState)(`month`);return(0,f.jsx)(l,{draftFilters:t,draftGroupBy:r,filterOptions:h,isPending:!1,onApply:m(),onChangeFilters:n,onChangeGroupBy:i,onClose:m(),onReset:()=>{n({recordType:`all`}),i(`month`)},open:!0})}var f,p,m,h,g,_,v,y,b;t((()=>{f=r(),p=e(n()),a(),s(),c(),{fn:m}=__STORYBOOK_MODULE_TEST__,h={...o,accounts:[{currency:`JPY`,id:`bank`,name:`三井住友银行`,type:`bank`},{currency:`JPY`,id:`cash`,name:`现金`,type:`cash`}],categories:[u(`food`,`饮食`,null,`food`),u(`lunch`,`午餐`,`food`,`bento`),u(`coffee`,`咖啡`,`food`,`coffee`),u(`transport`,`交通`,null,`bus`),u(`train`,`电车`,`transport`,`bullet-train`)],frequentMerchants:i.frequentMerchants,holders:[{id:`holder-me`,name:`鄧淞文`},{id:`holder-wife`,name:`妻`},{id:`none`,name:`未指定持有人`}],members:[{id:`member-me`,name:`我`},{id:`member-wife`,name:`妻`}],merchantTags:i.merchantTags,merchants:i.merchants,transactionItemSpecialStatusEnabled:!0},g={title:`Templates/Transactions/TransactionFilterSheet`,component:d,args:{initialFilters:{recordType:`all`}},parameters:{layout:`fullscreen`}},_={name:`未筛选`},v={name:`支出 / 本月 / 分类已选`,args:{initialFilters:{categoryId:`coffee`,dateFrom:`2026-12-01`,dateTo:`2026-12-31`,merchantId:`coffee`,recordType:`expense`}}},y={name:`自定义日期`,args:{initialFilters:{dateFrom:`2026-10-01`,dateTo:`2026-12-22`,recordType:`all`}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "未筛选"
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "支出 / 本月 / 分类已选",
  args: {
    initialFilters: {
      categoryId: "coffee",
      dateFrom: "2026-12-01",
      dateTo: "2026-12-31",
      merchantId: "coffee",
      recordType: "expense"
    }
  }
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "自定义日期",
  args: {
    initialFilters: {
      dateFrom: "2026-10-01",
      dateTo: "2026-12-22",
      recordType: "all"
    }
  }
}`,...y.parameters?.docs?.source}}},b=[`Default`,`Selected`,`CustomDate`]}))();export{y as CustomDate,_ as Default,v as Selected,b as __namedExportsOrder,g as default};