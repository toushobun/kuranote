import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,t as n}from"./NavigationFeedbackLink-n9-iVjjw.js";var r,i,a,o;e((()=>{t(),r={title:`Atoms/UI/NavigationFeedbackLink`,component:n,args:{href:`/accounts`,children:`账户管理`,sx:{display:`flex`,justifyContent:`flex-start`,p:2,width:`100%`}}},i={name:`默认`},a={name:`按下中（内容变淡）`,play:({canvasElement:e})=>{e.querySelector(`a`)?.dispatchEvent(new PointerEvent(`pointerdown`,{bubbles:!0,button:0,pointerId:1,pointerType:`touch`,isPrimary:!0}))}},i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "默认"
}`,...i.parameters?.docs?.source}}},a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  name: "按下中（内容变淡）",
  play: ({
    canvasElement
  }) => {
    canvasElement.querySelector("a")?.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true,
      button: 0,
      pointerId: 1,
      pointerType: "touch",
      isPrimary: true
    }));
  }
}`,...a.parameters?.docs?.source}}},o=[`Default`,`Pressed`]}))();export{i as Default,a as Pressed,o as __namedExportsOrder,r as default};