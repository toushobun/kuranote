import{i as e}from"./preload-helper-D2yxXLVK.js";import{a as t,c as n,d as r,f as i,i as a,m as o,n as s,o as c,u as l}from"./activityLogFixtures-BDlj73Js.js";import{n as u,t as d}from"./ActivityLogDetailDrawer-uyIXhKqJ.js";var f,p,m,h,g,_,v,y;e((()=>{l(),u(),{fn:f}=__STORYBOOK_MODULE_TEST__,p={title:`Organisms/Settings/ActivityLogDetailDrawer`,component:d,args:{activity:r({targets:[o]}),actor:a[`user-a`],canUndo:!0,names:t,now:s,onClose:f(),onUndo:f()}},m={name:`修改`},h={name:`之后又被改过`,args:{activity:r({targets:[{...o,undoStatus:`changed`}]})}},g={name:`批量删除`,args:{activity:r({targets:[c({change:`delete`}),c({change:`delete`,targetId:`record-2`})]})}},_={name:`商家改名`,args:{activity:r({targets:[n()]})}},v={name:`合并商家`,args:{activity:i}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "修改"
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "之后又被改过",
  args: {
    activity: ledgerActivity({
      targets: [{
        ...updateTarget,
        undoStatus: "changed"
      }]
    })
  }
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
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
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "商家改名",
  args: {
    activity: ledgerActivity({
      targets: [entityTarget()]
    })
  }
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "合并商家",
  args: {
    activity: merchantMergeActivity
  }
}`,...v.parameters?.docs?.source}}},y=[`Update`,`Changed`,`Batch`,`MerchantRename`,`MerchantMerge`]}))();export{g as Batch,h as Changed,v as MerchantMerge,_ as MerchantRename,m as Update,y as __namedExportsOrder,p as default};