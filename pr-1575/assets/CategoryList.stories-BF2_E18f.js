import{i as e}from"./preload-helper-D2yxXLVK.js";import{t}from"./jsx-runtime-Dwpk6tgA.js";import{n,t as r}from"./Stack-3DUK6jHs.js";import{n as i,t as a}from"./ConfirmDialogProvider-4mh2NPaz.js";import{a as o,n as s,o as c,r as l,t as u}from"./CategoryList-BQuIZ2dC.js";function d(e){let t=c();return(0,f.jsxs)(n,{spacing:2.5,children:[(0,f.jsx)(l,{filters:t}),(0,f.jsx)(u,{...e,filters:t})]})}var f,p,m,h,g,_,v,y,b,x,S,C,w,T,E,D,O,k,A,j;e((()=>{f=t(),r(),i(),s(),o(),{expect:p,userEvent:m,within:h}=__STORYBOOK_MODULE_TEST__,g=[{children:[{created_at:`2026-01-01T00:00:00.000Z`,icon_name:`bread`,id:`00000000-0000-4000-8000-000000000103`,name:`早餐`,parent_id:`00000000-0000-4000-8000-000000000101`,sort_order:10,type:`expense`},{created_at:`2026-01-01T00:00:00.000Z`,icon_name:`noodles`,id:`00000000-0000-4000-8000-000000000104`,name:`外食`,parent_id:`00000000-0000-4000-8000-000000000101`,sort_order:20,type:`expense`}],created_at:`2026-01-01T00:00:00.000Z`,icon_name:`dining`,id:`00000000-0000-4000-8000-000000000101`,name:`餐饮`,parent_id:null,sort_order:10,type:`expense`},{children:[],created_at:`2026-01-01T00:00:00.000Z`,icon_name:`supermarket`,id:`00000000-0000-4000-8000-000000000102`,name:`日常购物`,parent_id:null,sort_order:20,type:`expense`},{children:[{created_at:`2026-01-01T00:00:00.000Z`,icon_name:`cash`,id:`00000000-0000-4000-8000-000000000106`,name:`固定工资`,parent_id:`00000000-0000-4000-8000-000000000105`,sort_order:10,type:`income`}],created_at:`2026-01-01T00:00:00.000Z`,icon_name:`income`,id:`00000000-0000-4000-8000-000000000105`,name:`工资`,parent_id:null,sort_order:10,type:`income`}],_={title:`Organisms/Categories/CategoryList`,component:d,decorators:[e=>(0,f.jsx)(a,{children:(0,f.jsx)(e,{})})],args:{archiveCategoryAction:async()=>{},categories:g,ledgerId:`story-ledger`,loadRecordCountsAction:async()=>({recordCounts:{}}),mergeCategoryAction:async()=>{},moveCategoryAction:async()=>({}),onMoveFeedback:()=>{},onReorderError:()=>{},reorderCategoryAction:async()=>({}),updateCategoryAction:async()=>{}}},v={name:`分类管理列表`},y={name:`展开后小分类一行一行排列`,args:{categories:[{...g[0],children:[`早餐`,`午餐`,`晚餐`,`咖啡`,`水果`,`零食`,`外食`,`其他餐饮`].map((e,t)=>({...g[0].children[0],id:`food-${t}`,name:e,sort_order:t}))},...g.slice(1)]},play:async({canvasElement:e})=>{let t=h(e);await m.click(t.getByRole(`button`,{name:`展开餐饮`}))}},b={name:`搜索时平铺命中的小分类`,play:async({canvasElement:e})=>{let t=h(e);await m.type(t.getByRole(`searchbox`,{name:`搜索支出分类`}),`外食`),await p(t.getByText(`外食`)).toBeVisible(),await p(t.queryByRole(`button`,{name:/^(展开|收起)餐饮$/})).not.toBeInTheDocument(),await p(t.queryByText(`早餐`)).not.toBeInTheDocument()}},x={name:`只读列表`,args:{canManageCategories:!1}},S={name:`空状态`,args:{categories:[]}},C={name:`拖动临时收起，松手恢复展开`,play:async({canvasElement:e})=>{let t=h(e);await m.click(t.getByRole(`button`,{name:`展开餐饮`})),await p(t.getByRole(`button`,{name:`调整外食排序`})).toBeEnabled()},parameters:{docs:{description:{story:`拖动大分类时临时收起全部小分类，松手或按 Escape 后恢复原展开状态。小分类可在大分类内排序，也可拖到同类型的其他大分类下（收起的放到最后，展开的插到指定位置）；支持鼠标与触屏拖动。`}}}},w={name:`大分类全部折叠`,play:async({canvasElement:e})=>{let t=h(e);await p(t.getByRole(`button`,{name:`展开餐饮`})).toBeVisible(),await p(t.queryByText(`外食`)).not.toBeInTheDocument()}},T={name:`搜索无结果`,play:async({canvasElement:e})=>{let t=h(e);await m.type(t.getByRole(`searchbox`,{name:`搜索支出分类`}),`不存在`),await p(t.getByText(`无搜索结果`)).toBeVisible()}},E={name:`清空搜索恢复分组与拖动排序`,play:async({canvasElement:e})=>{let t=h(e),n=t.getByRole(`searchbox`,{name:`搜索支出分类`});await m.type(n,`外食`),await p(t.queryByRole(`button`,{name:`调整外食排序`})).not.toBeInTheDocument(),await m.clear(n),await p(t.getByRole(`button`,{name:`展开餐饮`})).toBeEnabled(),await p(t.getByRole(`button`,{name:`调整餐饮排序`})).toBeEnabled()}},D={name:`弹窗等宽按钮与归档样式`,play:async({canvasElement:e})=>{await m.click(h(e).getByRole(`button`,{name:`编辑餐饮`}));let t=h(await h(e.ownerDocument.body).findByRole(`dialog`)),n=t.getByRole(`button`,{name:`取消`}),r=t.getByRole(`button`,{name:`保存`});await p(n.getBoundingClientRect().width).toBeCloseTo(r.getBoundingClientRect().width,0),await p(n.getBoundingClientRect().top).toBe(r.getBoundingClientRect().top),await p(t.getByRole(`button`,{name:`删除该分类`}).getBoundingClientRect().bottom).toBeLessThan(n.getBoundingClientRect().top)}},O=(e,t,n,r)=>({created_at:`2026-01-01T00:00:00.000Z`,icon_name:n,id:`00000000-0000-4000-8000-00000000031${r}`,name:t,parent_id:`00000000-0000-4000-8000-000000000301`,sort_order:r*10,system_key:e,type:`expense`}),k={name:`系统分类：税费、优惠抵扣、手续费，固定在最后（#835）`,args:{categories:[...g,{children:[O(`consumption_tax`,`税费`,`tax`,1),O(`discount`,`优惠抵扣`,`coupon`,2),O(`transfer_fee`,`手续费`,`transfer-fee`,3)],created_at:`2026-01-01T00:00:00.000Z`,icon_name:`bill`,id:`00000000-0000-4000-8000-000000000301`,name:`系统分类`,parent_id:null,sort_order:99999,system_key:`system_expense`,type:`expense`}]},play:async({canvasElement:e})=>{let t=h(e);await m.click(t.getByRole(`button`,{name:`展开系统分类`})),await p(t.getByText(`优惠抵扣`)).toBeVisible(),await p(t.queryByRole(`button`,{name:`调整系统分类排序`})).not.toBeInTheDocument()}},A={name:`系统分类：特殊收入、退款、报销`,args:{categories:[...g,{created_at:`2026-01-01T00:00:00.000Z`,icon_name:`expense`,id:`00000000-0000-4000-8000-000000000201`,name:`特殊收入`,parent_id:null,sort_order:30,system_key:`special_income`,type:`income`,children:[{created_at:`2026-01-01T00:00:00.000Z`,icon_name:`cash`,id:`00000000-0000-4000-8000-000000000202`,name:`退款`,parent_id:`00000000-0000-4000-8000-000000000201`,sort_order:10,system_key:`refund`,type:`income`},{created_at:`2026-01-01T00:00:00.000Z`,icon_name:`reimbursement`,id:`00000000-0000-4000-8000-000000000203`,name:`报销`,parent_id:`00000000-0000-4000-8000-000000000201`,sort_order:20,system_key:`reimbursement`,type:`income`}]}]},play:async({canvasElement:e})=>{let t=h(e);await m.click(t.getByRole(`button`,{name:`收入`})),await m.click(t.getByRole(`button`,{name:`展开特殊收入`})),await p(t.getByText(`退款`)).toBeVisible(),await p(t.getByText(`报销`)).toBeVisible(),await p(t.queryByRole(`button`,{name:`编辑退款`})).not.toBeInTheDocument()}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: "分类管理列表"
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: "展开后小分类一行一行排列",
  args: {
    categories: [{
      ...categories[0],
      children: ["早餐", "午餐", "晚餐", "咖啡", "水果", "零食", "外食", "其他餐饮"].map((name, index) => ({
        ...categories[0].children[0],
        id: \`food-\${index}\`,
        name,
        sort_order: index
      }))
    }, ...categories.slice(1)]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "展开餐饮"
    }));
  }
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  name: "搜索时平铺命中的小分类",
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("searchbox", {
      name: "搜索支出分类"
    }), "外食");
    await expect(canvas.getByText("外食")).toBeVisible();
    await expect(canvas.queryByRole("button", {
      name: /^(展开|收起)餐饮$/
    })).not.toBeInTheDocument();
    await expect(canvas.queryByText("早餐")).not.toBeInTheDocument();
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  name: "只读列表",
  args: {
    canManageCategories: false
  }
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  name: "空状态",
  args: {
    categories: []
  }
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  name: "拖动临时收起，松手恢复展开",
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "展开餐饮"
    }));
    await expect(canvas.getByRole("button", {
      name: "调整外食排序"
    })).toBeEnabled();
  },
  parameters: {
    docs: {
      description: {
        story: "拖动大分类时临时收起全部小分类，松手或按 Escape 后恢复原展开状态。小分类可在大分类内排序，也可拖到同类型的其他大分类下（收起的放到最后，展开的插到指定位置）；支持鼠标与触屏拖动。"
      }
    }
  }
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  name: "大分类全部折叠",
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", {
      name: "展开餐饮"
    })).toBeVisible();
    await expect(canvas.queryByText("外食")).not.toBeInTheDocument();
  }
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  name: "搜索无结果",
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("searchbox", {
      name: "搜索支出分类"
    }), "不存在");
    await expect(canvas.getByText("无搜索结果")).toBeVisible();
  }
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  name: "清空搜索恢复分组与拖动排序",
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const search = canvas.getByRole("searchbox", {
      name: "搜索支出分类"
    });
    await userEvent.type(search, "外食");
    await expect(canvas.queryByRole("button", {
      name: "调整外食排序"
    })).not.toBeInTheDocument();
    await userEvent.clear(search);
    await expect(canvas.getByRole("button", {
      name: "展开餐饮"
    })).toBeEnabled();
    await expect(canvas.getByRole("button", {
      name: "调整餐饮排序"
    })).toBeEnabled();
  }
}`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "弹窗等宽按钮与归档样式",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: "编辑餐饮"
    }));
    const dialog = within(await within(canvasElement.ownerDocument.body).findByRole("dialog"));
    const cancel = dialog.getByRole("button", {
      name: "取消"
    });
    const submit = dialog.getByRole("button", {
      name: "保存"
    });
    await expect(cancel.getBoundingClientRect().width).toBeCloseTo(submit.getBoundingClientRect().width, 0);
    await expect(cancel.getBoundingClientRect().top).toBe(submit.getBoundingClientRect().top);
    const archive = dialog.getByRole("button", {
      name: "删除该分类"
    });
    await expect(archive.getBoundingClientRect().bottom).toBeLessThan(cancel.getBoundingClientRect().top);
  }
}`,...D.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "系统分类：税费、优惠抵扣、手续费，固定在最后（#835）",
  args: {
    categories: [...categories, {
      children: [systemExpenseChild("consumption_tax", "税费", "tax", 1), systemExpenseChild("discount", "优惠抵扣", "coupon", 2), systemExpenseChild("transfer_fee", "手续费", "transfer-fee", 3)],
      created_at: "2026-01-01T00:00:00.000Z",
      icon_name: "bill",
      id: "00000000-0000-4000-8000-000000000301",
      name: "系统分类",
      parent_id: null,
      sort_order: 99999,
      system_key: "system_expense" as const,
      type: "expense" as const
    }]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "展开系统分类"
    }));
    await expect(canvas.getByText("优惠抵扣")).toBeVisible();
    await expect(canvas.queryByRole("button", {
      name: "调整系统分类排序"
    })).not.toBeInTheDocument();
  }
}`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: "系统分类：特殊收入、退款、报销",
  args: {
    categories: [...categories, {
      created_at: "2026-01-01T00:00:00.000Z",
      icon_name: "expense",
      id: "00000000-0000-4000-8000-000000000201",
      name: "特殊收入",
      parent_id: null,
      sort_order: 30,
      system_key: "special_income" as const,
      type: "income" as const,
      children: [{
        created_at: "2026-01-01T00:00:00.000Z",
        icon_name: "cash",
        id: "00000000-0000-4000-8000-000000000202",
        name: "退款",
        parent_id: "00000000-0000-4000-8000-000000000201",
        sort_order: 10,
        system_key: "refund" as const,
        type: "income" as const
      }, {
        created_at: "2026-01-01T00:00:00.000Z",
        icon_name: "reimbursement",
        id: "00000000-0000-4000-8000-000000000203",
        name: "报销",
        parent_id: "00000000-0000-4000-8000-000000000201",
        sort_order: 20,
        system_key: "reimbursement" as const,
        type: "income" as const
      }]
    }]
  },
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "收入"
    }));
    await userEvent.click(canvas.getByRole("button", {
      name: "展开特殊收入"
    }));
    await expect(canvas.getByText("退款")).toBeVisible();
    await expect(canvas.getByText("报销")).toBeVisible();
    await expect(canvas.queryByRole("button", {
      name: "编辑退款"
    })).not.toBeInTheDocument();
  }
}`,...A.parameters?.docs?.source}}},j=[`Default`,`ManyChildren`,`ChildSearch`,`ReadOnly`,`Empty`,`DragSorting`,`Collapsed`,`NoSearchResults`,`SearchRestoresGroups`,`DialogButtons`,`SystemExpense`,`SystemIncome`]}))();export{b as ChildSearch,w as Collapsed,v as Default,D as DialogButtons,C as DragSorting,S as Empty,y as ManyChildren,T as NoSearchResults,x as ReadOnly,E as SearchRestoresGroups,k as SystemExpense,A as SystemIncome,j as __namedExportsOrder,_ as default};