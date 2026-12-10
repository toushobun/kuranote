import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./StorefrontOutlined-5KO1IzTF.js";import{n as i,t as a}from"./PickerDrawerHeader-CCJYQBvW.js";var o,s,c,l,u,d,f;e((()=>{o=t(),n(),i(),{userEvent:s,within:c}=__STORYBOOK_MODULE_TEST__,l={title:`Molecules/Transactions/PickerDrawerHeader`,component:a,args:{title:`选择商家`,closeLabel:`关闭`,onClose:()=>{}}},u={},d={args:{settings:{columns:4,onColumnsChange:()=>{},actions:[{label:`新增商家`,icon:(0,o.jsx)(r,{}),onClick:()=>{}}]}},play:async({canvasElement:e})=>{await s.click(await c(e).findByRole(`button`,{name:`设置`}))}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    settings: {
      columns: 4,
      onColumnsChange: () => {},
      actions: [{
        label: "新增商家",
        icon: <StorefrontOutlinedIcon />,
        onClick: () => {}
      }]
    }
  },
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(await within(canvasElement).findByRole("button", {
      name: "设置"
    }));
  }
}`,...d.parameters?.docs?.source}}},f=[`NoMenu`,`SettingsMenu`]}))();export{u as NoMenu,d as SettingsMenu,f as __namedExportsOrder,l as default};