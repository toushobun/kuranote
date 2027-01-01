import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Box-CkNDFXJd.js";import{n as i,t as a}from"./Button-BQfBXm2g.js";import{_ as o,d as s,f as c,g as l,h as u,m as d,p as f,u as p}from"./iframe-UdlJeR6x.js";function m(){let e=o();return(0,h.jsxs)(n,{sx:{display:`flex`,gap:1,p:2},children:[(0,h.jsx)(i,{onClick:()=>e.showSuccess({title:`保存成功`}),variant:`contained`,children:`保存`}),(0,h.jsx)(i,{color:`error`,onClick:()=>e.showFailure({description:`请稍后再试，或检查网络连接。`,title:`保存失败`}),variant:`outlined`,children:`失败`}),e.element]})}var h,g,_,v,y,b,x,S,C,w,T,E,D,O,k;e((()=>{h=t(),r(),a(),l(),g={title:`Molecules/UI/OperationFeedbackDialogs`},_={name:`成功反馈`,render:()=>(0,h.jsx)(u,{description:`这条记录已经保存，可以继续记录生活。`,onClose:()=>void 0,open:!0,title:`保存成功`})},v={name:`处理中反馈（后台上传保存中）`,render:()=>(0,h.jsx)(d,{description:`正在上传到服务器，可以继续操作。`,onClose:()=>void 0,open:!0,title:`保存中…`,tone:`pending`})},y={name:`失败反馈`,render:()=>(0,h.jsx)(c,{description:`请稍后再试，或检查网络连接。`,onClose:()=>void 0,open:!0,title:`保存失败`})},b={name:`连续弹出（新的把旧的往上挤）`,render:()=>(0,h.jsx)(m,{})},x={name:`操作反馈（按结果切换成功 / 失败）`,render:()=>(0,h.jsx)(f,{feedback:{kind:`failure`,message:`请稍后再试，或检查网络连接。`,title:`保存失败`},onClose:()=>void 0})},S={name:`弹窗保持打开时显示失败反馈`,render:()=>(0,h.jsxs)(h.Fragment,{children:[(0,h.jsx)(p,{open:!0,onCancel:()=>void 0,onConfirm:()=>void 0,title:`编辑账户`}),(0,h.jsx)(c,{open:!0,onClose:()=>void 0,title:`账户操作失败`,description:`请修改账户名称后重试。`})]})},C={name:`删除确认`,render:()=>(0,h.jsx)(s,{description:`删除后无法恢复。`,onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,title:`确认删除这条记录？`})},w={name:`删除确认（处理中）`,render:()=>(0,h.jsx)(s,{description:`删除后无法恢复。`,onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,pending:!0,title:`确认删除这条记录？`})},T={name:`删除确认（失败留在弹窗内）`,render:()=>(0,h.jsx)(s,{description:`删除后无法恢复。`,error:`网络异常，删除失败，请稍后重试。`,onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,title:`确认删除这条记录？`})},E={name:`自定义确认内容`,render:()=>(0,h.jsx)(p,{cancelLabel:`稍后再说`,confirmLabel:`继续`,description:`确认后会进入下一步。`,illustration:(0,h.jsx)(n,{"aria-hidden":`true`,sx:{bgcolor:`var(--user-theme-badge-bg)`,borderRadius:`50%`,height:72,width:72}}),onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,title:`继续这个操作？`})},D={name:`短文案确认（宽度随文字收窄）`,render:()=>(0,h.jsx)(p,{confirmLabel:`撤回`,description:`账户余额会随之变化。`,onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,title:`撤回这次删除？`})},O={name:`长文案确认（到上限后折行）`,render:()=>(0,h.jsx)(p,{description:`选中的 12 笔记录会一起删除，其中 3 笔有退款或报销关联，关联的原支出会恢复成未结清状态，账户余额也会随之变化。`,onCancel:()=>void 0,onConfirm:()=>void 0,open:!0,title:`删除选中的记录？`})},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  name: "成功反馈",
  render: () => <SuccessFeedbackDialog description="这条记录已经保存，可以继续记录生活。" onClose={() => undefined} open title="保存成功" />
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "处理中反馈（后台上传保存中）",
  render: () => <ProgressFeedbackDialog description="正在上传到服务器，可以继续操作。" onClose={() => undefined} open title="保存中…" tone="pending" />
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "失败反馈",
  render: () => <FailureFeedbackDialog description="请稍后再试，或检查网络连接。" onClose={() => undefined} open title="保存失败" />
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  name: "连续弹出（新的把旧的往上挤）",
  render: () => <StackedToastsDemo />
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  name: "操作反馈（按结果切换成功 / 失败）",
  render: () => <OperationFeedback feedback={{
    kind: "failure",
    message: "请稍后再试，或检查网络连接。",
    title: "保存失败"
  }} onClose={() => undefined} />
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  name: "弹窗保持打开时显示失败反馈",
  render: () => <>
      <ConfirmationDialog open onCancel={() => undefined} onConfirm={() => undefined} title="编辑账户" />
      <FailureFeedbackDialog open onClose={() => undefined} title="账户操作失败" description="请修改账户名称后重试。" />
    </>
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  name: "删除确认",
  render: () => <DeleteConfirmationDialog description="删除后无法恢复。" onCancel={() => undefined} onConfirm={() => undefined} open title="确认删除这条记录？" />
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  name: "删除确认（处理中）",
  render: () => <DeleteConfirmationDialog description="删除后无法恢复。" onCancel={() => undefined} onConfirm={() => undefined} open pending title="确认删除这条记录？" />
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  name: "删除确认（失败留在弹窗内）",
  render: () => <DeleteConfirmationDialog description="删除后无法恢复。" error="网络异常，删除失败，请稍后重试。" onCancel={() => undefined} onConfirm={() => undefined} open title="确认删除这条记录？" />
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  name: "自定义确认内容",
  render: () => <ConfirmationDialog cancelLabel="稍后再说" confirmLabel="继续" description="确认后会进入下一步。" illustration={<Box aria-hidden="true" sx={{
    bgcolor: "var(--user-theme-badge-bg)",
    borderRadius: "50%",
    height: 72,
    width: 72
  }} />} onCancel={() => undefined} onConfirm={() => undefined} open title="继续这个操作？" />
}`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "短文案确认（宽度随文字收窄）",
  render: () => <ConfirmationDialog confirmLabel="撤回" description="账户余额会随之变化。" onCancel={() => undefined} onConfirm={() => undefined} open title="撤回这次删除？" />
}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: "长文案确认（到上限后折行）",
  render: () => <ConfirmationDialog description="选中的 12 笔记录会一起删除，其中 3 笔有退款或报销关联，关联的原支出会恢复成未结清状态，账户余额也会随之变化。" onCancel={() => undefined} onConfirm={() => undefined} open title="删除选中的记录？" />
}`,...O.parameters?.docs?.source}}},k=[`Success`,`Pending`,`Failure`,`Stacked`,`OperationFailure`,`FailureAboveModal`,`DeleteConfirmation`,`DeleteConfirmationPending`,`DeleteConfirmationFailure`,`CustomConfirmation`,`ShortConfirmation`,`LongDescriptionConfirmation`]}))();export{E as CustomConfirmation,C as DeleteConfirmation,T as DeleteConfirmationFailure,w as DeleteConfirmationPending,y as Failure,S as FailureAboveModal,O as LongDescriptionConfirmation,x as OperationFailure,v as Pending,D as ShortConfirmation,b as Stacked,_ as Success,k as __namedExportsOrder,g as default};