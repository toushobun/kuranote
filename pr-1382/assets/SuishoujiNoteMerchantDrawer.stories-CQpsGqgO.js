import{i as e}from"./preload-helper-D2yxXLVK.js";import{a as t,n,o as r}from"./suishouji-u_uWOPdo.js";import{n as i,t as a}from"./SuishoujiNoteMerchantDrawer-Dri7EByF.js";var o,s,c,l,u,d;e((()=>{n(),i(),{userEvent:o,within:s}=__STORYBOOK_MODULE_TEST__,c={title:`Organisms/Settings/SuishoujiNoteMerchantDrawer`,component:a,args:{accepted:t,groups:r,onClose:()=>{},onConfirm:()=>{},open:!0,sessionId:1}},l={name:`认识的商家与可能是商家`},u={name:`修改商家名`,play:async({canvasElement:e})=>{let t=s(e.ownerDocument.body);await o.click(t.getByRole(`button`,{name:`修改商家名：鹤桥商业街`}))}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  name: "认识的商家与可能是商家"
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "修改商家名",
  play: async ({
    canvasElement
  }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole("button", {
      name: "修改商家名：鹤桥商业街"
    }));
  }
}`,...u.parameters?.docs?.source}}},d=[`Default`,`EditName`]}))();export{l as Default,u as EditName,d as __namedExportsOrder,c as default};