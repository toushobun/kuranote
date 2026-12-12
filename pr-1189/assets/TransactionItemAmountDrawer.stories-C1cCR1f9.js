import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,t as n}from"./TransactionItemAmountDrawer-CS9SqnUX.js";import{a as r,t as i}from"./transactionReceipt-DUPQ-E0c.js";var a,o,s,c,l,u,d;e((()=>{i(),t(),{expect:a,within:o}=__STORYBOOK_MODULE_TEST__,s={title:`Organisms/Transactions/TransactionItemAmountDrawer`,component:n,args:{open:!0,title:`餐饮 · 午餐`,categoryId:`lunch`,currency:`JPY`,value:``,quickAmounts:r.quickAmounts,onConfirm:()=>{},onClose:()=>{}},play:async({canvasElement:e})=>{let t=o(e.ownerDocument.body),n=await t.findByRole(`dialog`,{name:`餐饮 · 午餐 的金额`});a(n).toHaveAttribute(`aria-label`,`餐饮 · 午餐 的金额`),a(n.querySelector(`[data-bottom-sheet-drag-header]`)).toBeInTheDocument(),a(t.queryByRole(`heading`,{name:`餐饮 · 午餐 的金额`})).not.toBeInTheDocument()}},c={name:`上次与常用金额`},l={name:`没有对应快捷金额`,args:{quickAmounts:[]}},u={name:`人民币小数精度`,args:{currency:`CNY`}},c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "上次与常用金额"
}`,...c.parameters?.docs?.source}}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  name: "没有对应快捷金额",
  args: {
    quickAmounts: []
  }
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "人民币小数精度",
  args: {
    currency: "CNY"
  }
}`,...u.parameters?.docs?.source}}},d=[`QuickAmounts`,`NoQuickAmounts`,`Cny`]}))();export{u as Cny,l as NoQuickAmounts,c as QuickAmounts,d as __namedExportsOrder,s as default};