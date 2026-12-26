import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Box-B1nbfIRq.js";import{_ as i,d as a,f as o,g as s,h as c,m as l,p as u}from"./iframe-h2Btn6AE.js";var d,f,p,m,h,g,_,v,y,b,x,S,C,w;e((()=>{d=t(),r(),i(),f={title:`Molecules/UI/OperationFeedbackDialogs`},p={name:`成功反馈`,render:()=>(0,d.jsx)(s,{description:`这条记录已经保存，可以继续记录生活。`,onClose:()=>void 0,open:!0,title:`保存成功`})},m={name:`处理中反馈（后台上传保存中）`,render:()=>(0,d.jsx)(c,{description:`正在上传到服务器，可以继续操作。`,onClose:()=>void 0,open:!0,title:`保存中…`,tone:`pending`})},h={name:`失败反馈`,render:()=>(0,d.jsx)(u,{description:`请稍后再试，或检查网络连接。`,onClose:()=>void 0,open:!0,title:`保存失败`})},g={name:`操作反馈（按结果切换成功 / 失败）`,render:()=>(0,d.jsx)(l,{feedback:{kind:`failure`,message:`请稍后再试，或检查网络连接。`,title:`保存失败`},onClose:()=>void 0})},_={name:`弹窗保持打开时显示失败反馈`,render:()=>(0,d.jsxs)(d.Fragment,{children:[(0,d.jsx)(a,{open:!0,onCancel:()=>void 0,onConfirm:()=>void 0,title:`编辑账户`}),(0,d.jsx)(u,{open:!0,onClose:()=>void 0,title:`账户操作失败`,description:`请修改账户名称后重试。`})]})},v={name:`删除确认`,render:()=>(0,d.jsx)(o,{description:`删除后无法恢复。`,onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,title:`确认删除这条记录？`})},y={name:`删除确认（处理中）`,render:()=>(0,d.jsx)(o,{description:`删除后无法恢复。`,onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,pending:!0,title:`确认删除这条记录？`})},b={name:`删除确认（失败留在弹窗内）`,render:()=>(0,d.jsx)(o,{description:`删除后无法恢复。`,error:`网络异常，删除失败，请稍后重试。`,onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,title:`确认删除这条记录？`})},x={name:`自定义确认内容`,render:()=>(0,d.jsx)(a,{cancelLabel:`稍后再说`,confirmLabel:`继续`,description:`确认后会进入下一步。`,illustration:(0,d.jsx)(n,{"aria-hidden":`true`,sx:{bgcolor:`var(--user-theme-badge-bg)`,borderRadius:`50%`,height:72,width:72}}),onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,title:`继续这个操作？`})},S={name:`短文案确认（宽度随文字收窄）`,render:()=>(0,d.jsx)(a,{confirmLabel:`撤回`,description:`账户余额会随之变化。`,onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,title:`撤回这次删除？`})},C={name:`长文案确认（到上限后折行）`,render:()=>(0,d.jsx)(a,{description:`选中的 12 笔记录会一起删除，其中 3 笔有退款或报销关联，关联的原支出会恢复成未结清状态，账户余额也会随之变化。`,onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,title:`删除选中的记录？`})},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: "成功反馈",
  render: () => <SuccessFeedbackDialog description="这条记录已经保存，可以继续记录生活。" onClose={() => undefined} open title="保存成功" />
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "处理中反馈（后台上传保存中）",
  render: () => <ProgressFeedbackDialog description="正在上传到服务器，可以继续操作。" onClose={() => undefined} open title="保存中…" tone="pending" />
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: "失败反馈",
  render: () => <FailureFeedbackDialog description="请稍后再试，或检查网络连接。" onClose={() => undefined} open title="保存失败" />
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: "操作反馈（按结果切换成功 / 失败）",
  render: () => <OperationFeedback feedback={{
    kind: "failure",
    message: "请稍后再试，或检查网络连接。",
    title: "保存失败"
  }} onClose={() => undefined} />
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "弹窗保持打开时显示失败反馈",
  render: () => <>
      <ConfirmationDialog open onCancel={() => undefined} onConfirm={() => undefined} title="编辑账户" />
      <FailureFeedbackDialog open onClose={() => undefined} title="账户操作失败" description="请修改账户名称后重试。" />
    </>
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "删除确认",
  render: () => <DeleteConfirmationDialog description="删除后无法恢复。" onCancel={() => undefined} onConfirm={() => undefined} open title="确认删除这条记录？" />
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "删除确认（处理中）",
  render: () => <DeleteConfirmationDialog description="删除后无法恢复。" onCancel={() => undefined} onConfirm={() => undefined} open pending title="确认删除这条记录？" />
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  name: "删除确认（失败留在弹窗内）",
  render: () => <DeleteConfirmationDialog description="删除后无法恢复。" error="网络异常，删除失败，请稍后重试。" onCancel={() => undefined} onConfirm={() => undefined} open title="确认删除这条记录？" />
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  name: "自定义确认内容",
  render: () => <ConfirmationDialog cancelLabel="稍后再说" confirmLabel="继续" description="确认后会进入下一步。" illustration={<Box aria-hidden="true" sx={{
    bgcolor: "var(--user-theme-badge-bg)",
    borderRadius: "50%",
    height: 72,
    width: 72
  }} />} onCancel={() => undefined} onConfirm={() => undefined} open title="继续这个操作？" />
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  name: "短文案确认（宽度随文字收窄）",
  render: () => <ConfirmationDialog confirmLabel="撤回" description="账户余额会随之变化。" onCancel={() => undefined} onConfirm={() => undefined} open title="撤回这次删除？" />
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  name: "长文案确认（到上限后折行）",
  render: () => <ConfirmationDialog description="选中的 12 笔记录会一起删除，其中 3 笔有退款或报销关联，关联的原支出会恢复成未结清状态，账户余额也会随之变化。" onCancel={() => undefined} onConfirm={() => undefined} open title="删除选中的记录？" />
}`,...C.parameters?.docs?.source}}},w=[`Success`,`Pending`,`Failure`,`OperationFailure`,`FailureAboveModal`,`DeleteConfirmation`,`DeleteConfirmationPending`,`DeleteConfirmationFailure`,`CustomConfirmation`,`ShortConfirmation`,`LongDescriptionConfirmation`]}))();export{x as CustomConfirmation,v as DeleteConfirmation,b as DeleteConfirmationFailure,y as DeleteConfirmationPending,h as Failure,_ as FailureAboveModal,C as LongDescriptionConfirmation,g as OperationFailure,m as Pending,S as ShortConfirmation,p as Success,w as __namedExportsOrder,f as default};