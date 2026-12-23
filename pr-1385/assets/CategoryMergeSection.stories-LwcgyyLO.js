import{i as e}from"./preload-helper-D2yxXLVK.js";import{n as t,t as n}from"./CategoryMergeSection-DjXQ-sHj.js";function r(e,t,n,r){return{...i,icon_name:n,id:e,name:t,parent_id:r}}var i,a,o,s,c,l=e((()=>{i={created_at:`2026-01-01T00:00:00.000Z`,sort_order:10,type:`expense`},a={breakfast:`00000000-0000-4000-8000-000000001203`,coffee:`00000000-0000-4000-8000-000000001205`,dining:`00000000-0000-4000-8000-000000001201`,eatingOut:`00000000-0000-4000-8000-000000001204`,lunch:`00000000-0000-4000-8000-000000001206`,salary:`00000000-0000-4000-8000-000000001210`,shopping:`00000000-0000-4000-8000-000000001202`,train:`00000000-0000-4000-8000-000000001207`},o=a,s=[{...i,children:[r(o.breakfast,`早餐`,`bread`,o.dining),r(o.lunch,`午餐`,`bento`,o.dining),r(o.eatingOut,`外食`,`noodles`,o.dining)],icon_name:`dining`,id:o.dining,name:`餐饮`,parent_id:null},{...i,children:[r(o.coffee,`午餐 2`,`coffee`,o.shopping),r(o.train,`电车`,`train`,o.shopping)],icon_name:`supermarket`,id:o.shopping,name:`日常购物`,parent_id:null},{...i,children:[],icon_name:`income`,id:o.salary,name:`工资`,parent_id:null,type:`income`}],c={[o.breakfast]:31,[o.coffee]:17,[o.eatingOut]:12,[o.lunch]:58}})),u,d,f,p,m,h,g,_;e((()=>{t(),l(),{expect:u,userEvent:d,within:f}=__STORYBOOK_MODULE_TEST__,p={title:`Organisms/Categories/CategoryMergeSection`,component:n,args:{categories:s,loadRecordCountsAction:async()=>({recordCounts:c}),mergeAction:()=>{},mergePending:!1,mergeState:{},source:s[0].children[2]}},m={name:`合并入口`},h={name:`选择与哪个小分类合并`,play:async({canvasElement:e})=>{await d.click(f(e).getByRole(`button`,{name:`合并到其他小分类`})),await u(await f(e.ownerDocument.body).findByRole(`button`,{name:/^午餐58 笔记录/})).toBeVisible()}},g={name:`确认合并`,play:async({canvasElement:e})=>{await d.click(f(e).getByRole(`button`,{name:`合并到其他小分类`}));let t=f(e.ownerDocument.body);await d.click(await t.findByRole(`button`,{name:/^午餐58 笔记录/})),await u(await t.findByText(`合并后保留`)).toBeVisible()}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: "合并入口"
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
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
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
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
}`,...g.parameters?.docs?.source}}},_=[`Entry`,`Pick`,`Confirm`]}))();export{g as Confirm,m as Entry,h as Pick,_ as __namedExportsOrder,p as default};