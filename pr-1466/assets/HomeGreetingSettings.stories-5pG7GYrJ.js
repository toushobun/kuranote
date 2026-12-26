import{i as e}from"./preload-helper-D2yxXLVK.js";import{i as t,n,r,t as i}from"./homeGreetingSettingsTestUtils-DguARICd.js";var a,o,s,c,l,u;e((()=>{t(),n(),a=async()=>({error:`问候语设置保存失败，请稍后重试。`}),o={title:`Organisms/Settings/HomeGreetingSettings`,component:r,args:{action:i,initialSettings:{enabled:!0,holidayCountries:[`CN`,`JP`]}}},s={name:`启用（中国、日本）`},c={name:`关闭`,args:{initialSettings:{enabled:!1,holidayCountries:[`CN`]}}},l={name:`保存失败时回滚`,args:{action:a}},s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "启用（中国、日本）"
}`,...s.parameters?.docs?.source}}},c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  name: "关闭",
  args: {
    initialSettings: {
      enabled: false,
      holidayCountries: ["CN"]
    }
  }
}`,...c.parameters?.docs?.source}}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  name: "保存失败时回滚",
  args: {
    action: failingAction
  }
}`,...l.parameters?.docs?.source}}},u=[`Enabled`,`Disabled`,`SaveFailed`]}))();export{c as Disabled,s as Enabled,l as SaveFailed,u as __namedExportsOrder,o as default};