import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Box-B1nbfIRq.js";import{n as i,t as a}from"./TransactionActiveFilterBar-C9LKLoGr.js";var o,s,c,l,u,d;e((()=>{o=t(),r(),i(),s={title:`Templates/Transactions/TransactionActiveFilterBar`,component:a,args:{chips:[{key:`recordType`,label:`支出`},{key:`date`,label:`2026年12月`},{iconName:`coffee`,key:`category`,label:`饮食 / 咖啡`}],onClear:()=>void 0,onRemove:()=>void 0},decorators:[e=>(0,o.jsx)(n,{sx:{maxWidth:374,p:1},children:(0,o.jsx)(e,{})})]},c={name:`类型 / 日期 / 分类`},l={name:`商家头像 + 分组（横向滑动）`,args:{chips:[{key:`date`,label:`2026/10/01〜2026/12/22`},{avatar:{iconUrl:null,id:`seven`,kind:`merchant`},key:`merchantId`,label:`7-Eleven`},{avatar:{iconUrl:null,id:`cash`,kind:`account`},key:`accountId`,label:`现金`},{key:`groupBy`,label:`按日显示`}]}},u={name:`读取中（不可点）`,args:{disabled:!0}},c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "类型 / 日期 / 分类"
}`,...c.parameters?.docs?.source}}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  name: "商家头像 + 分组（横向滑动）",
  args: {
    chips: [{
      key: "date",
      label: "2026/10/01〜2026/12/22"
    }, {
      avatar: {
        iconUrl: null,
        id: "seven",
        kind: "merchant"
      },
      key: "merchantId",
      label: "7-Eleven"
    }, {
      avatar: {
        iconUrl: null,
        id: "cash",
        kind: "account"
      },
      key: "accountId",
      label: "现金"
    }, {
      key: "groupBy",
      label: "按日显示"
    }]
  }
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "读取中（不可点）",
  args: {
    disabled: true
  }
}`,...u.parameters?.docs?.source}}},d=[`Default`,`MerchantAndGroup`,`Loading`]}))();export{c as Default,u as Loading,l as MerchantAndGroup,d as __namedExportsOrder,s as default};