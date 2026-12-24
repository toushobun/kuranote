import{i as e}from"./preload-helper-D2yxXLVK.js";import{a as t,i as n,r}from"./merchants-CL__mPDT.js";import{n as i,t as a}from"./MerchantGroupList-BVCk0gbK.js";var o,s,c,l,u,d,f,p;e((()=>{t(),i(),{userEvent:o,within:s}=__STORYBOOK_MODULE_TEST__,c=[n({id:`tag-1`,name:`超市`}),n({icon:`dining`,id:`tag-2`,name:`餐饮`,sort_order:1}),n({icon:`parcel`,id:`tag-3`,name:`购物订阅`,sort_order:2})],l={title:`Organisms/Merchants/MerchantGroupList`,component:a,args:{archiveTagAction:async()=>({}),canManageMerchants:!0,createTagAction:async()=>({}),ledgerId:`story-ledger`,merchants:[r({id:`m-1`,display_name:`来福超市`,tags:[c[0]]}),r({id:`m-2`,display_name:`麦当劳`,note:`公司楼下`,tags:[c[1]]}),r({id:`m-3`,display_name:`吉野家`,tags:[c[1]]}),r({id:`m-4`,display_name:`Amazon`,tags:[c[0],c[2]]}),r({id:`m-5`,display_name:`街边小店`,tags:[]})],reorderMerchantsAction:async()=>({}),reorderTagsAction:async()=>({}),tags:c,updateTagAction:async()=>({})}},u={name:`全部收起`},d={name:`展开餐饮`,play:async({canvasElement:e})=>{await o.click(s(e).getByRole(`button`,{name:`展开餐饮`}))}},f={name:`只读成员`,args:{canManageMerchants:!1}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  name: "全部收起"
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  name: "展开餐饮",
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole("button", {
      name: "展开餐饮"
    }));
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: "只读成员",
  args: {
    canManageMerchants: false
  }
}`,...f.parameters?.docs?.source}}},p=[`Default`,`Expanded`,`ReadOnly`]}))();export{u as Default,d as Expanded,f as ReadOnly,p as __namedExportsOrder,l as default};