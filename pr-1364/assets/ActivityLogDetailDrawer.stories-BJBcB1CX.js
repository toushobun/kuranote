import{i as e}from"./preload-helper-D2yxXLVK.js";import{a as t,c as n,i as r,o as i,r as a,s as o,t as s}from"./activityLogFixtures-g1bAVq9K.js";import{n as c,t as l}from"./ActivityLogDetailDrawer-AbzJqo81.js";var u,d,f,p,m,h;e((()=>{i(),c(),{fn:u}=__STORYBOOK_MODULE_TEST__,d={title:`Organisms/Settings/ActivityLogDetailDrawer`,component:l,args:{activity:o({targets:[n]}),actor:a[`user-a`],canUndo:!0,names:r,now:s,onClose:u(),onUndo:u()}},f={name:`修改`},p={name:`之后又被改过`,args:{activity:o({targets:[{...n,undoStatus:`changed`}]})}},m={name:`批量删除`,args:{activity:o({targets:[t({change:`delete`}),t({change:`delete`,targetId:`record-2`})]})}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "修改"
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "之后又被改过",
  args: {
    activity: ledgerActivity({
      targets: [{
        ...updateTarget,
        undoStatus: "changed"
      }]
    })
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "批量删除",
  args: {
    activity: ledgerActivity({
      targets: [activityTarget({
        change: "delete"
      }), activityTarget({
        change: "delete",
        targetId: "record-2"
      })]
    })
  }
}`,...m.parameters?.docs?.source}}},h=[`Update`,`Changed`,`Batch`]}))();export{m as Batch,p as Changed,f as Update,h as __namedExportsOrder,d as default};