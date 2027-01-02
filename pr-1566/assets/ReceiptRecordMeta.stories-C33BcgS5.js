import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Box-CkNDFXJd.js";import{i,n as a,r as o,t as s}from"./transactionRecordMeta-4e6ii1hl.js";import{n as c,t as l}from"./ReceiptPaper-BOqrp3Eg.js";var u,d,f,p,m,h,g;e((()=>{u=t(),r(),s(),c(),i(),d={title:`Organisms/Transactions/ReceiptParts/ReceiptRecordMeta`,component:o,decorators:[e=>(0,u.jsx)(n,{sx:{maxWidth:390,p:2},children:(0,u.jsx)(l,{children:(0,u.jsx)(e,{})})})],args:{meta:a}},f={name:`多人账本：记录与修改`},p={name:`保存后没再改过`,args:{meta:{...a,updated:null}}},m={name:`随手记导入`,args:{meta:{...a,importSource:`suishouji`,updated:null}}},h={name:`单人账本：不写名字`,args:{meta:{...a,createdByName:null,updated:{at:`2026-12-25T00:12:00.000Z`,byName:null}}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "多人账本：记录与修改"
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "保存后没再改过",
  args: {
    meta: {
      ...recordMetaFixture,
      updated: null
    }
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "随手记导入",
  args: {
    meta: {
      ...recordMetaFixture,
      importSource: "suishouji",
      updated: null
    }
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "单人账本：不写名字",
  args: {
    meta: {
      ...recordMetaFixture,
      createdByName: null,
      updated: {
        at: "2026-12-25T00:12:00.000Z",
        byName: null
      }
    }
  }
}`,...h.parameters?.docs?.source}}},g=[`Modified`,`NotModified`,`Imported`,`SingleMember`]}))();export{m as Imported,f as Modified,p as NotModified,h as SingleMember,g as __namedExportsOrder,d as default};