import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,t as n}from"./EntityAvatarPickerDrawer-D-XMNnCo.js";var r,i,a,o,s,c,l,u;e((()=>{t(),{userEvent:r,within:i}=__STORYBOOK_MODULE_TEST__,a={title:`Molecules/UI/EntityAvatarPickerDrawer`,component:n,args:{iconUrl:`kura:bank`,imageActions:{download:async()=>({error:`没有取到这张图片，请确认是图片网址。`}),upload:async()=>({error:`Storybook 中不上传图片`})},kind:`account`,onClose:()=>{},onSelect:()=>{},open:!0}},o={name:`图标（账户）`},s={name:`图标（商家）`,args:{iconUrl:`kura:bread`,kind:`merchant`}},c={name:`图片`,play:async({canvasElement:e})=>{let t=i(e.ownerDocument.body);await r.click(t.getByRole(`button`,{name:`图片`}))}},l={name:`网址`,play:async({canvasElement:e})=>{let t=i(e.ownerDocument.body);await r.click(t.getByRole(`button`,{name:`网址`}))}},o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  name: "图标（账户）"
}`,...o.parameters?.docs?.source}}},s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "图标（商家）",
  args: {
    iconUrl: "kura:bread",
    kind: "merchant"
  }
}`,...s.parameters?.docs?.source}}},c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "图片",
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole("button", {
      name: "图片"
    }));
  }
}`,...c.parameters?.docs?.source}}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  name: "网址",
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole("button", {
      name: "网址"
    }));
  }
}`,...l.parameters?.docs?.source}}},u=[`Icons`,`MerchantIcons`,`Image`,`ImageUrl`]}))();export{o as Icons,c as Image,l as ImageUrl,s as MerchantIcons,u as __namedExportsOrder,a as default};