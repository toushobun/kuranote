import{c as e,i as t}from"./preload-helper-D2yxXLVK.js";import{t as n}from"./react-DAMDAfNa.js";import{t as r}from"./jsx-runtime-Dwpk6tgA.js";import{n as i,t as a}from"./Typography-uvHTT8D_.js";import{n as o,t as s}from"./Box-CW5QqM7g.js";import{n as c,t as l}from"./theme-C-owOh9L.js";import{B as u,V as d}from"./iframe-CmNCk2Lp.js";import{n as f,t as p}from"./Stack-CedAN9w3.js";import{n as m,t as h}from"./SoftCard-DxpsL40H.js";import{a as g,d as _,f as v,n as y,r as b,t as x}from"./SortableItem-BkmYNGnH.js";import{n as S,t as C}from"./DragIndicatorRounded-Bqsu6Tw8.js";var w,T,E,D,O,k,A;t((()=>{w=r(),S(),_(),s(),u(),p(),a(),T=e(n()),m(),c(),g(),y(),E={title:`Molecules/UI/SortableList`,component:b,args:{items:[`餐饮`,`日用`,`出行`],onReorder:()=>{},children:null},render:function(e){let[t,n]=(0,T.useState)(e.items);return(0,w.jsx)(b,{...e,items:t,onReorder:n,children:(0,w.jsx)(f,{spacing:1.5,sx:{maxWidth:480,p:2},children:t.map(e=>(0,w.jsx)(x,{id:e,children:t=>(0,w.jsx)(h,{sx:{p:2},children:(0,w.jsxs)(f,{direction:`row`,sx:{alignItems:`center`,justifyContent:`space-between`},children:[(0,w.jsx)(i,{children:e}),(0,w.jsx)(d,{...t,"aria-label":`调整${e}排序`,sx:{cursor:`grab`,touchAction:`none`},children:(0,w.jsx)(C,{})})]})})},e))})})}},D={name:`跟手抬起与实时让位`},O={name:`提交中禁用排序`,args:{disabled:!0}},k={name:`换行网格排序`,args:{items:[`早餐`,`外食`,`食材`,`咖啡`,`零食`,`日用品`,`交通`]},parameters:{docs:{description:{story:`flex-wrap 布局使用 rectSortingStrategy，拖动跨行项目时按二维矩形位置实时让位。`}}},render:function(e){let[t,n]=(0,T.useState)(e.items);return(0,w.jsx)(b,{...e,items:t,onReorder:n,strategy:v,children:(0,w.jsx)(o,{sx:{display:`flex`,flexWrap:`wrap`,gap:1,maxWidth:420,p:2},children:t.map(e=>(0,w.jsx)(x,{id:e,sx:{display:`inline-flex`,width:`auto`},children:t=>(0,w.jsxs)(o,{sx:{alignItems:`center`,bgcolor:`background.paper`,border:1,borderColor:`divider`,borderRadius:`${l.radius.full}px`,display:`inline-flex`,gap:.5,pl:1.5,pr:.5,py:.5},children:[(0,w.jsx)(i,{sx:{fontWeight:700},variant:`body2`,children:e}),(0,w.jsx)(d,{...t,"aria-label":`调整${e}排序`,size:`small`,sx:{cursor:`grab`,touchAction:`none`},children:(0,w.jsx)(C,{fontSize:`small`})})]})},e))})})}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: "跟手抬起与实时让位"
}`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: "提交中禁用排序",
  args: {
    disabled: true
  }
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  name: "换行网格排序",
  args: {
    items: ["早餐", "外食", "食材", "咖啡", "零食", "日用品", "交通"]
  },
  parameters: {
    docs: {
      description: {
        story: "flex-wrap 布局使用 rectSortingStrategy，拖动跨行项目时按二维矩形位置实时让位。"
      }
    }
  },
  render: function Grid(args) {
    const [items, setItems] = useState(args.items);
    return <SortableList {...args} items={items} onReorder={setItems} strategy={rectSortingStrategy}>
        <Box sx={{
        display: "flex",
        flexWrap: "wrap",
        gap: 1,
        maxWidth: 420,
        p: 2
      }}>
          {items.map(id => <SortableItem id={id} key={id} sx={{
          display: "inline-flex",
          width: "auto"
        }}>
              {handle => <Box sx={{
            alignItems: "center",
            bgcolor: "background.paper",
            border: 1,
            borderColor: "divider",
            borderRadius: \`\${designTokens.radius.full}px\`,
            display: "inline-flex",
            gap: 0.5,
            pl: 1.5,
            pr: 0.5,
            py: 0.5
          }}>
                  <Typography sx={{
              fontWeight: 700
            }} variant="body2">
                    {id}
                  </Typography>
                  <IconButton {...handle} aria-label={\`调整\${id}排序\`} size="small" sx={{
              cursor: "grab",
              touchAction: "none"
            }}>
                    <DragIndicatorRoundedIcon fontSize="small" />
                  </IconButton>
                </Box>}
            </SortableItem>)}
        </Box>
      </SortableList>;
  }
}`,...k.parameters?.docs?.source}}},A=[`Default`,`Disabled`,`WrappedGrid`]}))();export{D as Default,O as Disabled,k as WrappedGrid,A as __namedExportsOrder,E as default};