import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,r}from"./transactionStepFlow-C3G9jK34.js";import{n as i,t as a}from"./PickerColumnsProvider-CKMET3Wy.js";import{n as o,t as s}from"./ReceiptMerchantDrawer-DxgT0SE7.js";var c,l,u,d,f,p,m,h,g,_,v,y,b;e((()=>{c=t(),i(),r(),o(),{userEvent:l,within:u}=__STORYBOOK_MODULE_TEST__,d={title:`Organisms/Transactions/ReceiptMerchantDrawer`,component:s,args:{picker:{open:!0,suspended:!1,openPicker:()=>{},closePicker:()=>{},selectMerchant:()=>{},onAddMerchant:void 0},merchants:n.merchants,merchantTags:n.merchantTags,frequentMerchants:n.frequentMerchants}},f={name:`选择商家`},p={name:`有新增商家权限`,args:{picker:{...d.args.picker,onAddMerchant:()=>{}}}},m={name:`多标签和长列表`,args:{selectedMerchantId:`merchant-0`,merchants:Array.from({length:32},(e,t)=>({...n.merchants[t%n.merchants.length],id:`merchant-${t}`,name:`商家${t+1}`,tags:t%2==0?n.merchantTags:[n.merchantTags[0]]}))}},h={name:`每行 3 个`,decorators:[e=>(0,c.jsx)(a,{initialPreferences:{merchantPickerColumns:3},children:(0,c.jsx)(e,{})})]},g={name:`每行 6 个`,decorators:[e=>(0,c.jsx)(a,{initialPreferences:{merchantPickerColumns:6},children:(0,c.jsx)(e,{})})]},_=`セブン-イレブン.ファミリーマート.ローソン.Amazon.楽天市場.無印良品.UNIQLO.マツモトキヨシ.JR东日本.東京メトロ.スターバックス.マクドナルド.すき家.サイゼリヤ.イオン.西友.ドン・キホーテ.ヨドバシカメラ.ビックカメラ.ダイソー.Apple.Netflix.东京电力.东京燃气.公司.ニトリ.コストコ.成城石井`.split(`.`).map((e,t)=>({...n.merchants[t%n.merchants.length],id:`real-${t}`,name:e,icon_url:null,tags:[n.merchantTags[t%n.merchantTags.length]]})),v={name:`每行 6 个 · 常用 24 个`,args:{merchants:_,frequentMerchants:_.slice(0,24).map((e,t)=>({merchantId:e.id,recordCount:100-t}))},decorators:[e=>(0,c.jsx)(a,{initialPreferences:{merchantPickerColumns:6,frequentMerchantCount:24},children:(0,c.jsx)(e,{})})]},y={name:`设置菜单 · 每行 4 个`,args:{picker:{...d.args.picker,onAddMerchant:()=>{}},onAddPresets:()=>{}},play:async({canvasElement:e})=>{await l.click(await u(e.ownerDocument.body).findByRole(`button`,{name:`设置`}))}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "选择商家"
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "有新增商家权限",
  args: {
    picker: {
      ...meta.args.picker,
      onAddMerchant: () => {}
    }
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "多标签和长列表",
  args: {
    selectedMerchantId: "merchant-0",
    merchants: Array.from({
      length: 32
    }, (_, index) => ({
      ...flowFixture.merchants[index % flowFixture.merchants.length],
      id: \`merchant-\${index}\`,
      name: \`商家\${index + 1}\`,
      tags: index % 2 === 0 ? flowFixture.merchantTags : [flowFixture.merchantTags[0]]
    }))
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "每行 3 个",
  decorators: [Story => <PickerColumnsProvider initialPreferences={{
    merchantPickerColumns: 3
  }}>
        <Story />
      </PickerColumnsProvider>]
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "每行 6 个",
  decorators: [Story => <PickerColumnsProvider initialPreferences={{
    merchantPickerColumns: 6
  }}>
        <Story />
      </PickerColumnsProvider>]
}`,...g.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "每行 6 个 · 常用 24 个",
  args: {
    merchants: realMerchants,
    frequentMerchants: realMerchants.slice(0, 24).map((merchant, index) => ({
      merchantId: merchant.id,
      recordCount: 100 - index
    }))
  },
  decorators: [Story => <PickerColumnsProvider initialPreferences={{
    merchantPickerColumns: 6,
    frequentMerchantCount: 24
  }}>
        <Story />
      </PickerColumnsProvider>]
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "设置菜单 · 每行 4 个",
  args: {
    picker: {
      ...meta.args.picker,
      onAddMerchant: () => {}
    },
    onAddPresets: () => {}
  },
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole("button", {
      name: "设置"
    }));
  }
}`,...y.parameters?.docs?.source}}},b=[`Default`,`WithCreation`,`ManyMerchants`,`ThreeColumns`,`SixColumns`,`SixColumnsManyFrequent`,`SettingsMenu`]}))();export{f as Default,m as ManyMerchants,y as SettingsMenu,g as SixColumns,v as SixColumnsManyFrequent,h as ThreeColumns,p as WithCreation,b as __namedExportsOrder,d as default};