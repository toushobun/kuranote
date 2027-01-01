import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,t as n}from"./CategoryMergeSection-BjFGU7v7.js";import{n as r,r as i,t as a}from"./categoryMergeFixtures-D2DwuimO.js";var o,s,c,l,u,d,f,p;e((()=>{t(),i(),{expect:o,userEvent:s,within:c}=__STORYBOOK_MODULE_TEST__,l={title:`Organisms/Categories/CategoryMergeSection`,component:n,args:{categories:r,loadRecordCountsAction:async()=>({recordCounts:a}),mergeAction:()=>{},mergePending:!1,mergeState:{},source:r[0].children[2]}},u={name:`合并入口`},d={name:`选择与哪个小分类合并`,play:async({canvasElement:e})=>{await s.click(c(e).getByRole(`button`,{name:`合并到其他小分类`})),await o(await c(e.ownerDocument.body).findByRole(`button`,{name:/^午餐58 笔记录/})).toBeVisible()}},f={name:`确认合并`,play:async({canvasElement:e})=>{await s.click(c(e).getByRole(`button`,{name:`合并到其他小分类`}));let t=c(e.ownerDocument.body);await s.click(await t.findByRole(`button`,{name:/^午餐58 笔记录/})),await o(await t.findByText(`合并后保留`)).toBeVisible()}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "合并入口"
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  name: "选择与哪个小分类合并",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: "合并到其他小分类"
    }));
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByRole("button", {
      name: /^午餐58 笔记录/
    })).toBeVisible();
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "确认合并",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: "合并到其他小分类"
    }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("button", {
      name: /^午餐58 笔记录/
    }));
    await expect(await body.findByText("合并后保留")).toBeVisible();
  }
}`,...f.parameters?.docs?.source}}},p=[`Entry`,`Pick`,`Confirm`]}))();export{f as Confirm,u as Entry,d as Pick,p as __namedExportsOrder,l as default};