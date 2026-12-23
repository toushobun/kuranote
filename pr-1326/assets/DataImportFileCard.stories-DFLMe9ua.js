import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,t as n}from"./DataImportFileCard-DbCoT_WJ.js";var r,i,a,o,s,c;e((()=>{t(),r={title:`Organisms/Settings/DataImportFileCard`,component:n,args:{description:`在随手记 App 里导出 Excel 文件（可以带图片），选择后会自动检查。`,disabled:!1,fileName:null,isChecking:!1,onFileChange:()=>{}}},i={name:`未选择文件`},a={name:`检查中`,args:{fileName:`随手记家庭账本20261219.xlsx`,isChecking:!0}},o={name:`已选择`,args:{fileName:`随手记家庭账本20261219.xlsx`}},s={name:`文件错误`,args:{error:`文件无法解析，请确认文件未损坏且是有效的 Excel 文件。`,fileName:`a.xlsx`}},i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  name: "未选择文件"
}`,...i.parameters?.docs?.source}}},a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  name: "检查中",
  args: {
    fileName: "随手记家庭账本20261219.xlsx",
    isChecking: true
  }
}`,...a.parameters?.docs?.source}}},o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  name: "已选择",
  args: {
    fileName: "随手记家庭账本20261219.xlsx"
  }
}`,...o.parameters?.docs?.source}}},s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  name: "文件错误",
  args: {
    error: "文件无法解析，请确认文件未损坏且是有效的 Excel 文件。",
    fileName: "a.xlsx"
  }
}`,...s.parameters?.docs?.source}}},c=[`Empty`,`Checking`,`Selected`,`FileError`]}))();export{a as Checking,i as Empty,s as FileError,o as Selected,c as __namedExportsOrder,r as default};