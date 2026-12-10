import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,r as n}from"./transactionStepFlow-CBFmsXNX.js";import{n as r,t as i}from"./ReceiptMerchantDrawer-7TyQXHIx.js";var a,o,s,c,l;e((()=>{n(),r(),a={title:`Organisms/Transactions/ReceiptMerchantDrawer`,component:i,args:{picker:{open:!0,suspended:!1,openPicker:()=>{},closePicker:()=>{},selectMerchant:()=>{},onAddMerchant:void 0},merchants:t.merchants,merchantTags:t.merchantTags,frequentMerchants:t.frequentMerchants}},o={name:`选择商家`},s={name:`有新增商家权限`,args:{picker:{...a.args.picker,onAddMerchant:()=>{}}}},c={name:`多标签和长列表`,args:{selectedMerchantId:t.merchants[0].id,merchants:Array.from({length:32},(e,n)=>({...t.merchants[n%t.merchants.length],id:`merchant-${n}`,name:`商家${n+1}`,tags:n%2==0?t.merchantTags:[t.merchantTags[0]]}))}},o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  name: "选择商家"
}`,...o.parameters?.docs?.source}}},s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "有新增商家权限",
  args: {
    picker: {
      ...meta.args.picker,
      onAddMerchant: () => {}
    }
  }
}`,...s.parameters?.docs?.source}}},c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "多标签和长列表",
  args: {
    selectedMerchantId: flowFixture.merchants[0].id,
    merchants: Array.from({
      length: 32
    }, (_, index) => ({
      ...flowFixture.merchants[index % flowFixture.merchants.length],
      id: \`merchant-\${index}\`,
      name: \`商家\${index + 1}\`,
      tags: index % 2 === 0 ? flowFixture.merchantTags : [flowFixture.merchantTags[0]]
    }))
  }
}`,...c.parameters?.docs?.source}}},l=[`Default`,`WithCreation`,`ManyMerchants`]}))();export{o as Default,c as ManyMerchants,s as WithCreation,l as __namedExportsOrder,a as default};