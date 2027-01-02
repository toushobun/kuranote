import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Box-CkNDFXJd.js";import{i,n as a,r as o,t as s}from"./transactionRecordMeta-r11OTNAo.js";import{n as c,t as l}from"./ReceiptPaper-DsMT8_0K.js";var u,d,f,p,m,h,g,_,v;e((()=>{u=t(),r(),s(),c(),i(),d={title:`Organisms/Transactions/ReceiptParts/ReceiptRecordMeta`,component:o,decorators:[e=>(0,u.jsx)(n,{sx:{maxWidth:390,p:2},children:(0,u.jsx)(l,{children:(0,u.jsx)(e,{})})})],args:{meta:a}},f={name:`多人账本：记录与修改`},p={name:`保存后没再改过`,args:{meta:{...a,updated:null}}},m={name:`随手记导入`,args:{meta:{...a,importSource:`suishouji`,updated:null}}},h={name:`单人账本：不写名字`,args:{meta:{...a,createdByName:null,updated:{at:`2026-12-25T00:12:00.000Z`,byName:null,viaApiToken:!1}}}},g={name:`AI 代记，之后自己改过`,args:{meta:{...a,createdViaApiToken:!0,updated:{at:`2026-12-25T00:12:00.000Z`,byName:`鄧淞文`,viaApiToken:!1}}}},_={name:`单人账本：AI 代记`,args:{meta:{...a,createdByName:null,createdViaApiToken:!0,updated:null}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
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
        byName: null,
        viaApiToken: false
      }
    }
  }
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "AI 代记，之后自己改过",
  args: {
    meta: {
      ...recordMetaFixture,
      createdViaApiToken: true,
      updated: {
        at: "2026-12-25T00:12:00.000Z",
        byName: "鄧淞文",
        viaApiToken: false
      }
    }
  }
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "单人账本：AI 代记",
  args: {
    meta: {
      ...recordMetaFixture,
      createdByName: null,
      createdViaApiToken: true,
      updated: null
    }
  }
}`,..._.parameters?.docs?.source}}},v=[`Modified`,`NotModified`,`Imported`,`SingleMember`,`ViaAi`,`ViaAiSingleMember`]}))();export{m as Imported,f as Modified,p as NotModified,h as SingleMember,g as ViaAi,_ as ViaAiSingleMember,v as __namedExportsOrder,d as default};